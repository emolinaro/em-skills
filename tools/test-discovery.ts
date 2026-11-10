// Offline discovery report. Native probes run only in a home this process
// creates, with a clean environment and an OS sandbox denying network and
// writes outside that temporary tree.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  AGENTS,
  correctLink,
  projectRoots,
  skills as skillDirectories,
  userRoots,
  validateRoot,
  type Agent,
  type SkillDirectory,
  type UserRoots,
} from "./lib/skills";
import { isPsychDate, isPsychFloat, psychParse } from "./lib/psych-yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

interface RunResult {
  status: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

function firstLine(value: unknown): string {
  const text = value instanceof Error ? value.message : String(value);
  return text.split(/\r?\n/, 1)[0].trim();
}

function executable(name: string, env: NodeJS.ProcessEnv): string | undefined {
  const pathValue = env.PATH ?? "";
  for (const directory of pathValue.split(path.delimiter)) {
    const candidate = path.join(directory, name);
    try {
      if (!fs.statSync(candidate).isFile()) continue;
      fs.accessSync(candidate, fs.constants.X_OK);
      return fs.realpathSync(candidate);
    } catch {
      continue;
    }
  }
  return undefined;
}

function sandboxProfile(scratch: string): string {
  return `(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (subpath ${JSON.stringify(
    scratch,
  )}) (literal "/dev/null"))`;
}

function killGroup(pid: number | undefined): void {
  if (pid === undefined) return;
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }
}

let captureSequence = 0;

// opencode is a Bun binary that can exit with buffered stdout still undelivered
// when stdout is a pipe, so a pipe capture truncates its skill listing once
// enough skills are installed. Capture through the filesystem instead: the
// loader writes to an inherited regular file, which does not drop the tail.
async function runSandboxed(
  command: string[],
  env: NodeJS.ProcessEnv,
  scratch: string,
  project: string,
  timeoutSeconds: number,
): Promise<RunResult> {
  const profile = sandboxProfile(scratch);
  captureSequence += 1;
  const prefix = path.join(scratch, `.probe-${process.pid}-${captureSequence}`);
  const stdoutPath = `${prefix}.stdout`;
  const stderrPath = `${prefix}.stderr`;
  const stdoutFd = fs.openSync(stdoutPath, "w");
  const stderrFd = fs.openSync(stderrPath, "w");
  const child = spawn("/usr/bin/sandbox-exec", ["-p", profile, ...command], {
    cwd: project,
    env,
    detached: true,
    stdio: ["ignore", stdoutFd, stderrFd],
  });
  fs.closeSync(stdoutFd);
  fs.closeSync(stderrFd);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    killGroup(child.pid);
  }, timeoutSeconds * 1000);
  const status = await new Promise<number | null>((resolve) => {
    child.on("close", (code) => resolve(code));
  });
  clearTimeout(timer);
  let stdout = "";
  let stderr = "";
  try {
    stdout = fs.readFileSync(stdoutPath, "utf8");
    stderr = fs.readFileSync(stderrPath, "utf8");
  } finally {
    fs.rmSync(stdoutPath, { force: true });
    fs.rmSync(stderrPath, { force: true });
  }
  return { status, stdout, stderr, timedOut };
}

async function runClaudeProbe(
  binary: string,
  log: string,
  env: NodeJS.ProcessEnv,
  scratch: string,
  project: string,
): Promise<{ status: number | null; timedOut: boolean }> {
  fs.rmSync(log, { force: true });
  const profile = sandboxProfile(scratch);
  const child = spawn(
    "/usr/bin/sandbox-exec",
    ["-p", profile, binary, "--debug-file", log, "-p", "hello"],
    {
      cwd: project,
      env,
      detached: true,
      stdio: ["ignore", "ignore", "ignore"],
    },
  );
  let timedOut = false;
  let complete = false;
  const closed = new Promise<number | null>((resolve) => {
    child.on("close", (code) => resolve(code));
  });
  const deadline = Date.now() + 25_000;
  while (child.exitCode === null && Date.now() < deadline) {
    try {
      const text = fs.readFileSync(log, "utf8");
      if (text.includes("Loading skills from:") && /Loaded \d+ unique skills/.test(text)) {
        complete = true;
        break;
      }
    } catch {
      // The log is not created yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!complete && child.exitCode === null) timedOut = true;
  if (timedOut || complete) killGroup(child.pid);
  const status = await closed;
  return { status, timedOut };
}

async function sandboxedCapture(
  command: string[],
  env: NodeJS.ProcessEnv,
  scratch: string,
  project: string,
): Promise<string> {
  const result = await runSandboxed(command, env, scratch, project, 25);
  if (result.timedOut) throw new Error("native loader timed out after 25 seconds");
  if (result.status !== 0) {
    throw new Error(`native loader failed: ${firstLine(result.stderr)}`);
  }
  return result.stdout;
}

function missingText(names: string[]): string {
  return names.join(", ");
}

function sameRealPath(left: string, right: string): boolean {
  try {
    return fs.realpathSync(left) === fs.realpathSync(right);
  } catch {
    return left === right;
  }
}

export async function nativeProbe(
  agent: Agent,
  env: NodeJS.ProcessEnv,
  scratch: string,
  project: string,
  skillList: SkillDirectory[],
): Promise<string> {
  if (!fs.existsSync("/usr/bin/sandbox-exec")) {
    return "not executed: OS network/write sandbox unavailable";
  }

  const binaryName = agent === "claude-code" ? "claude" : agent;
  const binary = executable(binaryName, env);
  if (!binary) return `not executed: ${binaryName} is not installed`;

  const found = new Set<string>();
  const missing: string[] = [];
  switch (agent) {
    case "pi": {
      const candidates = [
        path.resolve(binary, "../core/skills.js"),
        path.resolve(path.dirname(binary), "../libexec/lib/node_modules/@earendil-works/pi-coding-agent/dist/core/skills.js"),
        path.resolve(path.dirname(binary), "../libexec/lib/node_modules/@mariozechner/pi-coding-agent/dist/core/skills.js"),
      ];
      const loader = candidates.find((candidate) => fs.existsSync(candidate));
      const node = executable("node", env);
      if (!loader || !node) return "not executed: bundled loadSkills module or node unavailable";
      const script =
        'const {loadSkills} = await import("file://" + process.argv[1]); const skills = loadSkills({cwd:process.cwd(),skillPaths:[],includeDefaults:true}).skills; for (const skill of skills) console.log(skill.name + "\\t" + skill.filePath);';
      const output = await sandboxedCapture([node, "--input-type=module", "-e", script, loader], env, scratch, project);
      for (const line of output.split(/\r?\n/)) {
        const [name, filePath] = line.split("\t");
        if (name && filePath) {
          const source = skillList.find((skill) => skill.name === name);
          if (source && sameRealPath(filePath, source.skillFile)) found.add(name);
        }
      }
      for (const skill of skillList) if (!found.has(skill.name)) missing.push(skill.name);
      if (missing.length > 0) throw new Error(`${agent}: native loader missed ${missingText(missing)}`);
      return `PASS: ${skillList.length} skills seen via bundled loadSkills({includeDefaults:true}); network denied, credentials absent`;
    }
    case "opencode": {
      const output = await sandboxedCapture([binary, "--pure", "debug", "skill"], env, scratch, project);
      const entries = JSON.parse(output) as Array<{ name?: string; location?: string }>;
      for (const entry of entries) {
        if (!entry.name || !entry.location) continue;
        const source = skillList.find((skill) => skill.name === entry.name);
        if (source && sameRealPath(entry.location, source.skillFile)) found.add(entry.name);
      }
      for (const skill of skillList) if (!found.has(skill.name)) missing.push(skill.name);
      if (missing.length > 0) throw new Error(`${agent}: native loader missed ${missingText(missing)}`);
      return `PASS: ${skillList.length} skills seen via opencode --pure debug skill; network denied, credentials absent`;
    }
    case "codex": {
      const output = await sandboxedCapture([binary, "debug", "prompt-input"], env, scratch, project);
      const entries = JSON.parse(output) as Array<{ content?: Array<{ text?: string }> }>;
      const catalog = entries
        .flatMap((entry) => entry.content ?? [])
        .map((entry) => entry.text)
        .filter((text): text is string => typeof text === "string")
        .filter((text) => text.includes("<skills_instructions>"))
        .join("\n");
      for (const skill of skillList) {
        if (!catalog.includes(`- ${skill.name}:`) || !catalog.includes(`/${skill.name}/SKILL.md`)) {
          missing.push(skill.name);
        }
      }
      if (missing.length > 0) throw new Error(`${agent}: native loader missed ${missingText(missing)}`);
      return `PASS: ${skillList.length} skills seen via codex debug prompt-input (rendered skill catalog); network denied, credentials absent`;
    }
    case "claude-code": {
      const log = path.join(scratch, "claude-code-debug.log");
      const { status, timedOut } = await runClaudeProbe(binary, log, env, scratch, project);
      if (timedOut) throw new Error("native loader timed out after 25 seconds");
      let text = "";
      try {
        text = fs.readFileSync(log, "utf8");
      } catch {
        text = "";
      }
      const loading = /Loading skills from:[^\n]*?\buser=([^,\n]+)/.exec(text);
      const loaded = /Loaded \d+ unique skills \([^\n]*?\buser: (\d+)/.exec(text);
      if (!loading || !loaded) {
        return `loader not verified: installed claude wrote no parseable skill-loading debug lines (exit status ${status ?? "unknown"})`;
      }
      const loadedRoot = loading[1];
      const loadedCount = Number(loaded[1]);
      if (loadedCount !== skillList.length) {
        throw new Error(`${agent}: native loader saw ${loadedCount} of ${skillList.length} user skills`);
      }
      const expectedRoot = userRoots(env)["claude-code"];
      if (!sameRealPath(loadedRoot, expectedRoot)) {
        throw new Error(`${agent}: native loader reported user root ${loadedRoot}, expected ${expectedRoot}`);
      }
      return `PASS: ${loadedCount} skills seen via claude --debug-file skill-loading log; network denied, credentials absent`;
    }
  }
}

async function report(
  env: NodeJS.ProcessEnv,
  project: string,
  nativeScratch?: string,
  layoutOnly = false,
): Promise<boolean> {
  const roots: UserRoots = userRoots(env);
  const projects = projectRoots(project);
  const skillList = skillDirectories(ROOT);
  let failures = 0;

  for (const agent of AGENTS) {
    const root = roots[agent];
    console.log(`\n${agent}:`);
    console.log(`  User root (installer): ${root}`);
    for (const projectRoot of projects[agent]) {
      const count = skillList.filter((skill) => correctLink(path.join(projectRoot, skill.name), skill)).length;
      console.log(
        `  Project root: ${projectRoot} (${count}/${skillList.length} repository links; not installed by default)`,
      );
    }
    console.log("  Ancestor/shared-root rules: see docs/agent-discovery.md");
    try {
      validateRoot(root);
    } catch (error) {
      console.error(`${agent}: ${firstLine(error)}`);
      failures += 1;
      continue;
    }
    const missing: string[] = [];
    for (const skill of skillList) {
      if (!correctLink(path.join(root, skill.name), skill)) {
        missing.push(skill.name);
        console.error(`${agent}/${skill.name}: missing or foreign install`);
      }
    }
    console.log(
      `  Layout: ${skillList.length - missing.length}/${skillList.length} links resolve to this repository's SKILL.md files`,
    );
    failures += missing.length;

    if (nativeScratch && !layoutOnly && missing.length === 0) {
      try {
        const result = await nativeProbe(agent, env, nativeScratch, project, skillList);
        console.log(`  Agent loader: ${result}`);
      } catch (error) {
        console.error(`${agent}: ${firstLine(error)}`);
        failures += 1;
      }
    } else if (nativeScratch) {
      console.log("  Agent loader: not executed; directory-layout verification only (--layout-only)");
    } else {
      console.log("  Agent loader: not executed; directory-layout verification only (existing HOME is read-only)");
    }
  }
  return failures === 0;
}

function checklist(): void {
  const registryText = fs.readFileSync(path.join(ROOT, "registry.yaml"), "utf8");
  const registry = psychParse(registryText, { datePermitted: false });
  if (!registry || typeof registry !== "object" || !Array.isArray((registry as { intents?: unknown }).intents)) {
    throw new Error("registry.yaml: intents must be a list");
  }
  console.log("\n# Fresh-session behavior checklist (each supported agent)");
  console.log("Use a disposable project and a fresh session for every prompt. Record loaded skills.");
  console.log(
    "For behavior-shaping skills, also record a no-skill baseline. Layout/loader checks do not prove activation.",
  );
  const malformedEntryClass = (value: unknown): string => {
    if (value === null) return "NilClass";
    if (Array.isArray(value)) return "Array";
    if (isPsychFloat(value)) return "Float";
    switch (typeof value) {
      case "string":
        return "String";
      case "boolean":
        return value ? "TrueClass" : "FalseClass";
      case "number":
      case "bigint":
        return "Integer";
      default:
        return typeof value;
    }
  };
  for (const entry of (registry as { intents: unknown[] }).intents) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry) || isPsychFloat(entry) || isPsychDate(entry)) {
      console.log(`\n## (skipped malformed entry: ${malformedEntryClass(entry)})`);
      continue;
    }
    const record = entry as Record<string, unknown>;
    const requireKey = (key: string): unknown => {
      if (!(key in record)) throw new Error(`key not found: "${key}"`);
      return record[key];
    };
    const owner = requireKey("owner");
    const guide = record.guide;
    const ownerSkill = record.owner_skill;
    const guideTruthy = guide !== undefined && guide !== null && guide !== false;
    const ownerSkillTruthy = ownerSkill !== undefined && ownerSkill !== null && ownerSkill !== false;
    const ownerText = typeof owner === "string" ? owner : "";
    const skill = guideTruthy ? guide : ownerSkillTruthy ? ownerSkill : ownerText;
    const source =
      guideTruthy || !ownerText.startsWith("external:")
        ? `skills/${skill}/SKILL.md`
        : `~/.agents/skills/${skill}/SKILL.md (external, installed by dotfiles)`;
    console.log(`\n## ${skill}\n\nIntent owner: \`${ownerText}\`\n\nSkill source: \`${source}\``);
    if (ownerSkillTruthy) console.log(`\nShipped owner skill: \`${ownerSkill}\` (installed by dotfiles).`);
    console.log(`\nExplicit invocation: Use the ${skill} skill for this request.`);
    console.log(`\nPositive prompts that must load \`${skill}\`:\n`);
    const positive = requireKey("positive");
    for (const prompt of Array.isArray(positive) ? positive : []) console.log(`- [ ] ${prompt}`);
    console.log(`\nNear-miss prompts that must not load \`${skill}\`:\n`);
    const nearMiss = requireKey("near_miss");
    for (const prompt of Array.isArray(nearMiss) ? nearMiss : []) console.log(`- [ ] ${prompt}`);
  }
}

const USAGE = `Usage: test-discovery [--home DIR] [--project DIR] [--layout-only] [--checklist]
Default: install and verify all agents in a disposable HOME; never use real config.
    --home DIR      Read-only layout report for an existing HOME, with environment root overrides
    --project DIR   Project base for the existing-HOME report
    --layout-only   Skip sandboxed native loader probes
    --checklist     Also print manual activation and behavior prompts
    -h, --help      Show usage`;

function usage(): void {
  console.log(USAGE);
}

function usageError(message: string): void {
  console.error(`test-discovery: ${message}`);
  console.error(USAGE);
}

async function main(): Promise<number> {
  let home: string | undefined;
  let project = process.cwd();
  let layoutOnly = false;
  let showChecklist = false;
  let index = 0;
  const argv = process.argv.slice(2);
  while (index < argv.length) {
    const argument = argv[index];
    if (argument === "--home") {
      if (index + 1 >= argv.length) {
        usageError("missing argument: --home");
        return 1;
      }
      home = argv[index + 1];
      index += 2;
    } else if (argument.startsWith("--home=")) {
      home = argument.slice("--home=".length);
      index += 1;
    } else if (argument === "--project") {
      if (index + 1 >= argv.length) {
        usageError("missing argument: --project");
        return 1;
      }
      project = argv[index + 1];
      index += 2;
    } else if (argument.startsWith("--project=")) {
      project = argument.slice("--project=".length);
      index += 1;
    } else if (argument === "--layout-only") {
      layoutOnly = true;
      index += 1;
    } else if (argument === "--checklist") {
      showChecklist = true;
      index += 1;
    } else if (argument === "-h" || argument === "--help") {
      usage();
      return 0;
    } else if (argument.startsWith("-") && argument !== "-") {
      usageError(`invalid option: ${argument}`);
      return 1;
    } else {
      usageError(`invalid argument: ${argument}`);
      return 1;
    }
  }

  let success = true;
  if (home !== undefined) {
    success = await report({ ...process.env, HOME: home }, project);
  } else {
    const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "em-skills-discovery-")));
    try {
      const fixtureHome = path.join(scratch, "home");
      const fixtureProject = path.join(scratch, "project");
      fs.mkdirSync(fixtureHome, { recursive: true });
      fs.mkdirSync(path.join(fixtureProject, ".git"), { recursive: true });
      fs.mkdirSync(path.join(scratch, "tmp"), { recursive: true });
      console.log(`Disposable discovery fixture: ${scratch}`);
      const env: NodeJS.ProcessEnv = {
        PATH: process.env.PATH,
        HOME: fixtureHome,
        TMPDIR: path.join(scratch, "tmp"),
        XDG_CONFIG_HOME: path.join(fixtureHome, ".config"),
        XDG_DATA_HOME: path.join(fixtureHome, ".local/share"),
        XDG_CACHE_HOME: path.join(fixtureHome, ".cache"),
        XDG_STATE_HOME: path.join(fixtureHome, ".local/state"),
        OPENCODE_DISABLE_MODELS_FETCH: "1",
        OPENCODE_DISABLE_AUTOUPDATE: "1",
      };
      const installed = spawnSync(path.join(ROOT, "install/skills"), [], {
        cwd: scratch,
        env,
        stdio: "inherit",
      });
      if (installed.status !== 0) throw new Error("fixture installation failed");
      success = await report(env, fixtureProject, scratch, layoutOnly);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  }

  if (showChecklist) {
    try {
      checklist();
    } catch (error) {
      console.error(`test-discovery: ${firstLine(error)}`);
      success = false;
    }
  }
  return success ? 0 : 1;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(`test-discovery: ${firstLine(error)}`);
    process.exitCode = 1;
  });
