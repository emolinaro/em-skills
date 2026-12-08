#!/usr/bin/env node
/**
 * Containerised trigger proof for the em-skills repository.
 *
 * Each probe runs in a fresh container with a throwaway HOME, the skill tree
 * mounted read-only, and the mechanism owners pre-installed. The proof is the
 * load: the harness parses the pi session transcript inside that HOME and
 * records which skills/<name>/SKILL.md files the agent actually read.
 *
 * This file is deliberately outside the shipped install path. It proves the
 * skills; it is not installed for users.
 */

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const VERSIONS = JSON.parse(fs.readFileSync(path.join(HERE, "versions.json"), "utf8"));
const EXCLUSIONS = JSON.parse(fs.readFileSync(path.join(HERE, "exclusions.json"), "utf8")).exclusions;
const DEFAULT_IMAGE = "em-skills-proof:local";

const APPEND_SYSTEM_PROMPT = [
  "This is a read-only skill-activation probe.",
  "The only available tool is read, so do not attempt to execute the request.",
  "If the user request matches one or more of the available skills, read each matching SKILL.md now.",
  "If none match, read no skill.",
  "Then reply with one line: LOADED: <comma-separated skill names> or LOADED: NONE.",
  "Do not answer the underlying task.",
].join(" ");

const USAGE = `Usage: node proof/run.mjs [options]

Required environment for a real run:
  PROOF_PI_API_KEY       API key for the model provider
  PROOF_PI_BASE_URL      OpenAI-compatible base URL, for example https://api.example.com/v1
  PROOF_PI_MODEL         Model id, for example deepseek-ai/DeepSeek-V4.1-Flash-1017

Optional environment:
  PROOF_PI_PROVIDER      Provider name written to models.json (default: ucloud-ai)
  PROOF_PI_API           Pi API type (default: openai-completions)
  PROOF_PI_THINKING      Pi thinking level (default: off)
  PROOF_PI_CONTEXT_WINDOW  Context window (default: 1048576)
  PROOF_PI_MAX_TOKENS    Max output tokens (default: 65536)

Options:
  --jobs N               Bounded parallel containers (default: 4)
  --timeout SEC          Per-container timeout in seconds (default: 180)
  --skills NAME[,NAME]   Run only these skills
  --image TAG            Image tag (default: ${DEFAULT_IMAGE})
  --output DIR           Result directory (default: proof/results/latest)
  --work-dir DIR         Keep raw probes in DIR instead of a temporary directory
  --skip-build           Reuse an existing image
  --dry-run              Print the matrix without building or probing
  --strict               Exit non-zero when any probe or mechanism check fails
  --help                 Show this help
`;

function parseArgs(argv) {
  const options = {
    jobs: 4,
    timeout: 180,
    skills: null,
    image: DEFAULT_IMAGE,
    output: path.join(HERE, "results", "latest"),
    workDir: null,
    skipBuild: false,
    dryRun: false,
    strict: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const takeValue = () => {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for ${arg}`);
      index += 1;
      return value;
    };
    const [name, inline] = arg.startsWith("--") ? arg.slice(2).split("=", 2) : [arg, undefined];

    switch (name) {
      case "jobs":
        options.jobs = Number(inline ?? takeValue());
        break;
      case "timeout":
        options.timeout = Number(inline ?? takeValue());
        break;
      case "skills":
        options.skills = (inline ?? takeValue()).split(",").map((value) => value.trim()).filter(Boolean);
        break;
      case "image":
        options.image = inline ?? takeValue();
        break;
      case "output":
        options.output = path.resolve(inline ?? takeValue());
        break;
      case "work-dir":
        options.workDir = path.resolve(inline ?? takeValue());
        break;
      case "skip-build":
        options.skipBuild = true;
        break;
      case "dry-run":
        options.dryRun = true;
        break;
      case "strict":
        options.strict = true;
        break;
      case "help":
      case "h":
        options.help = true;
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!Number.isInteger(options.jobs) || options.jobs < 1) throw new Error("--jobs must be a positive integer");
  if (!Number.isFinite(options.timeout) || options.timeout < 10) throw new Error("--timeout must be at least 10 seconds");
  return options;
}

function readModelConfig() {
  const config = {
    provider: process.env.PROOF_PI_PROVIDER || "ucloud-ai",
    baseUrl: process.env.PROOF_PI_BASE_URL || "",
    model: process.env.PROOF_PI_MODEL || "",
    apiKey: process.env.PROOF_PI_API_KEY || "",
    api: process.env.PROOF_PI_API || "openai-completions",
    thinking: process.env.PROOF_PI_THINKING || "off",
    contextWindow: Number(process.env.PROOF_PI_CONTEXT_WINDOW || 1048576),
    maxTokens: Number(process.env.PROOF_PI_MAX_TOKENS || 65536),
  };

  const missing = [];
  if (!config.baseUrl) missing.push("PROOF_PI_BASE_URL");
  if (!config.model) missing.push("PROOF_PI_MODEL");
  if (!config.apiKey) missing.push("PROOF_PI_API_KEY");
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }
  return config;
}

function readSkillDescription(skill) {
  const body = fs.readFileSync(path.join(REPO, "skills", skill, "SKILL.md"), "utf8");
  const match = body.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error(`Skill has no frontmatter: ${skill}`);
  const frontmatter = YAML.parse(match[1]);
  if (typeof frontmatter?.description !== "string") throw new Error(`Skill has no description: ${skill}`);
  return frontmatter.description;
}

function loadMatrix(options) {
  const registry = YAML.parse(fs.readFileSync(path.join(REPO, "registry.yaml"), "utf8"));
  const intents = new Map();
  for (const intent of registry.intents || []) {
    if (intent.guide) intents.set(intent.guide, intent);
    if (typeof intent.owner === "string" && !intent.owner.startsWith("external:")) {
      intents.set(intent.owner, intent);
    }
  }

  const skillNames = fs
    .readdirSync(path.join(REPO, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(REPO, "skills", entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();

  const selected = options.skills ? skillNames.filter((name) => options.skills.includes(name)) : skillNames;
  if (options.skills) {
    const unknown = options.skills.filter((name) => !skillNames.includes(name));
    if (unknown.length > 0) throw new Error(`Unknown skill(s): ${unknown.join(", ")}`);
  }
  if (selected.length === 0) {
    throw new Error("No skills selected; --skills must name at least one local skill");
  }

  const rows = selected.map((skill) => {
    const intent = intents.get(skill);
    if (!intent) throw new Error(`No registry intent owns local skill: ${skill}`);
    const positive = (intent.positive || [])[0];
    const nearMiss = (intent.near_miss || [])[0];
    const exclusion = EXCLUSIONS[skill];
    if (!positive) throw new Error(`Registry intent for ${skill} has no positive prompt`);
    if (!nearMiss) throw new Error(`Registry intent for ${skill} has no near-miss prompt`);
    if (!exclusion) throw new Error(`No exclusion probe for ${skill}`);
    if (!exclusion.prompt || !exclusion.source_phrase) throw new Error(`Incomplete exclusion probe for ${skill}`);

    const description = readSkillDescription(skill);
    if (!description.includes(exclusion.source_phrase)) {
      throw new Error(`Exclusion source phrase for ${skill} is not in its frontmatter description: ${exclusion.source_phrase}`);
    }

    return {
      skill,
      intent: intent.intent,
      positive,
      near_miss: nearMiss,
      exclusion: exclusion.prompt,
      exclusion_source: exclusion.source,
      exclusion_phrase: exclusion.source_phrase,
      exclusion_alternative: exclusion.alternative || "",
      exclusion_note: exclusion.note || "",
    };
  });

  if (!options.skills && rows.length !== 32) {
    throw new Error(`Expected 32 local skills, found ${rows.length}`);
  }
  const unknownExclusions = Object.keys(EXCLUSIONS).filter((name) => !skillNames.includes(name));
  if (unknownExclusions.length > 0) {
    throw new Error(`Exclusion probe names unknown skill(s): ${unknownExclusions.join(", ")}`);
  }
  return rows;
}

function runCommand(command, args, { timeoutMs, env = process.env, onTimeout, maxOutput = 2_000_000 } = {}) {
  const started = Date.now();
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      resolve({ error, code: null, signal: null, timedOut: false, stdout: "", stderr: String(error), durationMs: 0 });
      return;
    }

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;
    let hardKill = null;

    const timer = timeoutMs
      ? setTimeout(async () => {
          timedOut = true;
          try {
            if (onTimeout) await onTimeout();
            else child.kill("SIGKILL");
          } catch (error) {
            stderr += `\n[harness] timeout handling failed: ${error.message}`;
          }
          hardKill = setTimeout(() => {
            try {
              child.kill("SIGKILL");
            } catch {
              // The process already exited.
            }
          }, 5000);
          hardKill.unref();
        }, timeoutMs)
      : null;

    const finish = (code, signal) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (hardKill) clearTimeout(hardKill);
      resolve({ code, signal, timedOut, stdout, stderr, durationMs: Date.now() - started });
    };

    child.stdout.on("data", (chunk) => {
      if (stdout.length < maxOutput) stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      if (stderr.length < maxOutput) stderr += chunk.toString();
    });
    child.on("error", (error) => {
      stderr += `\n${error.message}`;
      finish(null, null);
    });
    child.on("close", (code, signal) => finish(code, signal));
  });
}

function digest(text) {
  return createHash("sha256").update(text).digest("hex");
}

async function buildImage(options) {
  const buildArgs = {
    BASE_IMAGE: VERSIONS.baseImage,
    PI_VERSION: VERSIONS.pi,
    TREEHOUSE_VERSION: VERSIONS.treehouse,
    NO_MISTAKES_VERSION: VERSIONS.noMistakes,
    CHROME_DEVTOOLS_AXI_VERSION: VERSIONS.chromeDevtoolsAxi,
    GH_AXI_VERSION: VERSIONS.ghAxi,
    LAVISH_AXI_VERSION: VERSIONS.lavishAxi,
    QUOTA_AXI_VERSION: VERSIONS.quotaAxi,
    TASKS_AXI_VERSION: VERSIONS.tasksAxi,
  };

  const args = ["build", "-t", options.image, "-f", path.join(HERE, "Dockerfile")];
  for (const [key, value] of Object.entries(buildArgs)) args.push("--build-arg", `${key}=${value}`);
  args.push(HERE);

  console.log(`Building ${options.image} from ${VERSIONS.baseImage}`);
  const result = await runCommand("docker", args, { timeoutMs: 20 * 60 * 1000, maxOutput: 20_000_000 });
  if (result.stdout) process.stderr.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.code !== 0) {
    throw new Error(`Image build failed with exit ${result.code}${result.timedOut ? " (timeout)" : ""}`);
  }
}

async function inspectImage(image) {
  const result = await runCommand(
    "docker",
    ["image", "inspect", "--format", "{{.Id}}\t{{.Os}}/{{.Architecture}}\t{{.Created}}", image],
    { timeoutMs: 30000 },
  );
  if (result.code !== 0) return { id: null, platform: null, created: null };
  const [id, platform, created] = result.stdout.trim().split("\t");
  return { id, platform, created };
}

async function checkMechanisms(options) {
  const name = `em-proof-mechanisms-${Date.now().toString(36)}`;
  const result = await runCommand(
    "docker",
    [
      "run",
      "--rm",
      "--init",
      "--name",
      name,
      "--user",
      "1001:1001",
      "-e",
      "NO_MISTAKES_NO_UPDATE_CHECK=1",
      "-e",
      "NO_MISTAKES_TELEMETRY=off",
      options.image,
      "/opt/proof/check-mechanisms.mjs",
    ],
    {
      timeoutMs: 180000,
      onTimeout: async () => {
        await runCommand("docker", ["kill", name], { timeoutMs: 15000 });
      },
    },
  );

  const rows = [];
  for (const line of result.stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [id, code, ...rest] = line.split("\t");
    rows.push({ id, exit_code: Number(code), output: rest.join("\t").slice(0, 300) });
  }

  const expected = {
    "treehouse-version": { version: VERSIONS.treehouse },
    "treehouse-status": {},
    "no-mistakes-version": { version: VERSIONS.noMistakes },
    "no-mistakes-status": {},
    "pi-version": { version: VERSIONS.pi },
    "chrome-devtools-axi-version": { version: VERSIONS.chromeDevtoolsAxi },
    "chrome-devtools-axi-help": {},
    "gh-axi-version": { version: VERSIONS.ghAxi },
    "gh-axi-help": {},
    "lavish-axi-version": { version: VERSIONS.lavishAxi },
    "lavish-axi-help": {},
    "quota-axi-version": { version: VERSIONS.quotaAxi },
    "quota-axi-help": {},
    "tasks-axi-version": { version: VERSIONS.tasksAxi },
    "tasks-axi-help": {},
  };

  for (const row of rows) {
    const rule = expected[row.id] || {};
    const reasons = [];
    if (row.exit_code !== 0) reasons.push(`exit ${row.exit_code}`);
    if (!row.output) reasons.push("empty output");
    else if (rule.version && row.output !== rule.version) {
      reasons.push(`expected version ${rule.version}, found ${row.output}`);
    }
    row.ok = reasons.length === 0;
    row.reason = reasons.join("; ");
  }

  const seen = new Set(rows.map((row) => row.id));
  const missing = Object.keys(expected).filter((id) => !seen.has(id));
  for (const id of missing) {
    rows.push({ id, exit_code: null, output: "", ok: false, reason: "check did not run" });
  }

  return {
    ok: rows.length === Object.keys(expected).length && rows.every((row) => row.ok),
    rows,
    duration_ms: result.durationMs,
    timed_out: result.timedOut,
    exit_code: result.code,
    stderr: result.stderr.slice(0, 2000),
  };
}

async function checkProbeInputs(options, skillNames, runId) {
  const preflightDir = path.join(options.workDir, "preflight");
  try {
    await fsp.rm(preflightDir, { recursive: true, force: true });
    await copyProbeInputs(preflightDir);
    const name = `em-proof-inputs-${runId}`;
    const result = await runCommand(
      "docker",
      [
        "run",
        "--rm",
        "--init",
        "--name",
        name,
        "--user",
        "1001:1001",
        "-v",
        `${path.join(preflightDir, "skills")}:/skills:ro`,
        "-v",
        `${path.join(preflightDir, "workspace")}:/workspace:ro`,
        options.image,
        "/opt/proof/check-inputs.mjs",
        "/skills",
        "/workspace",
        ...skillNames,
      ],
      {
        timeoutMs: 60000,
        onTimeout: async () => {
          await runCommand("docker", ["kill", name], { timeoutMs: 15000 });
        },
      },
    );
    if (result.timedOut || result.code !== 0) {
      const detail = (result.stderr || result.stdout).trim();
      const cause = result.timedOut ? "timed out after 60s" : `exited ${result.code}`;
      throw new Error(`Probe inputs are not readable by uid 1001 (preflight ${cause})${detail ? `: ${detail}` : ""}`);
    }
  } finally {
    await fsp.rm(preflightDir, { recursive: true, force: true });
  }
}

function modelsJson(config) {
  const provider = {
    baseUrl: config.baseUrl,
    api: config.api,
    apiKey: "$PROOF_PI_API_KEY",
    models: [
      {
        id: config.model,
        name: config.model,
        reasoning: true,
        input: ["text"],
        contextWindow: config.contextWindow,
        maxTokens: config.maxTokens,
      },
    ],
  };

  if (config.api === "openai-completions") {
    provider.compat = {
      supportsDeveloperRole: false,
      supportsReasoningEffort: true,
      supportsUsageInStreaming: false,
      supportsStrictMode: false,
      maxTokensField: "max_tokens",
    };
  }

  return { providers: { [config.provider]: provider } };
}

async function chmodReadableTree(root) {
  await fsp.chmod(root, 0o755);
  for (const entry of await fsp.readdir(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) await chmodReadableTree(full);
    else await fsp.chmod(full, 0o644);
  }
}

async function copyProbeInputs(probeDir) {
  await fsp.mkdir(probeDir, { recursive: true });
  const skillsDir = path.join(probeDir, "skills");
  const workspaceDir = path.join(probeDir, "workspace");
  await fsp.cp(path.join(REPO, "skills"), skillsDir, { recursive: true });
  await fsp.cp(path.join(HERE, "fixture"), workspaceDir, { recursive: true });
  await chmodReadableTree(skillsDir);
  await chmodReadableTree(workspaceDir);
}

async function prepareProbeDir(probeDir, config) {
  await fsp.rm(probeDir, { recursive: true, force: true });
  const agentDir = path.join(probeDir, "user", ".pi", "agent");
  await fsp.mkdir(path.join(agentDir, "sessions"), { recursive: true });
  await fsp.mkdir(path.join(probeDir, "out"), { recursive: true });
  await fsp.chmod(probeDir, 0o777);
  await fsp.chmod(path.join(probeDir, "user"), 0o777);
  await fsp.chmod(path.join(probeDir, "user", ".pi"), 0o777);
  await fsp.chmod(agentDir, 0o777);
  await fsp.chmod(path.join(agentDir, "sessions"), 0o777);
  await fsp.chmod(path.join(probeDir, "out"), 0o777);

  const modelsPath = path.join(agentDir, "models.json");
  await fsp.writeFile(modelsPath, `${JSON.stringify(modelsJson(config), null, 2)}\n`);
  await fsp.chmod(modelsPath, 0o644);

  const settingsPath = path.join(agentDir, "settings.json");
  await fsp.writeFile(
    settingsPath,
    `${JSON.stringify(
      {
        defaultProvider: config.provider,
        defaultModel: config.model,
        defaultThinkingLevel: config.thinking,
        retry: { enabled: false },
      },
      null,
      2,
    )}\n`,
  );
  await fsp.chmod(settingsPath, 0o644);
  await copyProbeInputs(probeDir);
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walkFiles(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

function parseJsonl(file) {
  const entries = [];
  const text = fs.readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line));
    } catch {
      // A killed probe can leave a partial final line. Earlier entries remain valid evidence.
    }
  }
  return entries;
}

function extractReadPaths(entries) {
  const paths = [];
  for (const entry of entries) {
    const message = entry.message;
    if (message && message.role === "assistant") {
      for (const block of message.content || []) {
        if (block.type === "toolCall" && block.name === "read" && typeof block.arguments?.path === "string") {
          paths.push(block.arguments.path);
        }
      }
    }
    if (entry.type === "tool_execution_start" && entry.toolName === "read" && typeof entry.args?.path === "string") {
      paths.push(entry.args.path);
    }
  }
  return [...new Set(paths)];
}

function skillFromReadPath(readPath) {
  const resolved = path.posix.normalize(
    readPath.startsWith("/") ? readPath : path.posix.join("/workspace", readPath),
  );
  const match = resolved.match(/^\/skills\/([^/]+)\/SKILL\.md$/);
  return match ? match[1] : null;
}

function finalAssistantText(entries) {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const message = entries[index].message;
    if (message?.role === "assistant") {
      const text = (message.content || [])
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();
      if (text) return text;
    }
  }
  return "";
}

// A session that dies before the model acts still writes an assistant message with
// empty content and stopReason "error". Counting it as a turn would record a
// dying model as an observation, so only turns that carry text or a tool call
// count as usable evidence.
function assistantTurnProducedOutput(message) {
  return (message.content || []).some(
    (block) =>
      (block.type === "text" && typeof block.text === "string" && block.text.trim() !== "") ||
      block.type === "toolCall",
  );
}

function countAssistantTurns(entries) {
  return entries.filter(
    (entry) => entry.message?.role === "assistant" && assistantTurnProducedOutput(entry.message),
  ).length;
}

async function readEvidence(probeDir) {
  const sessionRoot = path.join(probeDir, "user", ".pi", "agent", "sessions");
  const sessionFiles = walkFiles(sessionRoot).filter((file) => file.endsWith(".jsonl"));
  const entries = sessionFiles.flatMap((file) => parseJsonl(file));
  const readPaths = extractReadPaths(entries);
  const loadedSkills = [...new Set(readPaths.map(skillFromReadPath).filter(Boolean))].sort();
  return {
    sessionFiles: sessionFiles.map((file) => path.relative(probeDir, file)),
    readPaths,
    loadedSkills,
    assistantTurns: countAssistantTurns(entries),
    finalText: finalAssistantText(entries).slice(0, 1200),
    transcriptSha256: sessionFiles.length > 0 ? digest(sessionFiles.map((file) => fs.readFileSync(file, "utf8")).join("\n")) : null,
  };
}

async function runProbe(row, kind, prompt, options, config, runId) {
  const probeDir = path.join(options.workDir, "probes", `${row.skill}__${kind}`);
  await prepareProbeDir(probeDir, config);

  const containerName = `em-proof-${runId}-${row.skill}-${kind}`
    .replace(/[^a-zA-Z0-9_.-]/g, "-")
    .slice(0, 63);

  const args = [
    "run",
    "--rm",
    "--init",
    "--name",
    containerName,
    "--user",
    "1001:1001",
    "-e",
    "HOME=/probe/user",
    "-e",
    "PI_CODING_AGENT_DIR=/probe/user/.pi/agent",
    "-e",
    "PI_OFFLINE=1",
    "-e",
    "PI_SKIP_VERSION_CHECK=1",
    "-e",
    "PI_TELEMETRY=0",
    "-e",
    "PROOF_PI_API_KEY",
    "-v",
    `${probeDir}:/probe`,
    "-v",
    `${path.join(probeDir, "skills")}:/skills:ro`,
    "-v",
    `${path.join(probeDir, "workspace")}:/workspace:ro`,
    "-w",
    "/workspace",
    options.image,
    "pi",
    "--no-skills",
    "--skill",
    "/skills",
    "--no-context-files",
    "--no-extensions",
    "--no-prompt-templates",
    "--no-themes",
    "--no-approve",
    "--session-dir",
    "/probe/user/.pi/agent/sessions",
    "--provider",
    config.provider,
    "--model",
    config.model,
    "--thinking",
    config.thinking,
    "--mode",
    "json",
    "--tools",
    "read",
    "--append-system-prompt",
    APPEND_SYSTEM_PROMPT,
    "-p",
    prompt,
  ];

  const result = await runCommand("docker", args, {
    timeoutMs: options.timeout * 1000,
    env: { ...process.env, PROOF_PI_API_KEY: config.apiKey },
    onTimeout: async () => {
      await runCommand("docker", ["kill", containerName], { timeoutMs: 15000 });
    },
  });

  // Best effort cleanup. --rm normally handles it; a killed CLI can leave the name behind.
  await runCommand("docker", ["rm", "-f", containerName], { timeoutMs: 15000 });

  const evidence = await readEvidence(probeDir);
  const targetLoaded = evidence.loadedSkills.includes(row.skill);
  const expected = kind === "positive" ? "target-loaded" : "target-not-loaded";

  let status;
  let reason = "";
  const usableTranscript = evidence.sessionFiles.length > 0 && evidence.assistantTurns > 0;
  if (targetLoaded) {
    status = kind === "positive" ? "pass" : "fail";
    if (kind !== "positive") {
      reason = `${kind} probe loaded the target skill`;
    } else if (result.timedOut) {
      reason = `target loaded before the ${options.timeout}s container timeout`;
    } else if (result.code !== 0) {
      reason = `container exited ${result.code} after the target was loaded`;
    }
  } else if (!usableTranscript) {
    status = "error";
    reason = "no usable pi session transcript in the isolated HOME (no assistant text or tool call)";
  } else if (result.timedOut) {
    status = "error";
    reason = `container timeout after ${options.timeout}s before the probe could be judged`;
  } else if (result.code !== 0) {
    status = "error";
    reason = `container exited ${result.code} without a usable outcome`;
  } else if (kind === "positive") {
    status = "fail";
    reason = "positive prompt did not load the target skill";
  } else {
    status = "pass";
  }

  await fsp.writeFile(
    path.join(probeDir, "out", "stdout.jsonl"),
    result.stdout.slice(0, 2_000_000),
  );
  await fsp.writeFile(
    path.join(probeDir, "out", "stderr.txt"),
    result.stderr.slice(0, 2_000_000),
  );

  return {
    skill: row.skill,
    probe: kind,
    prompt,
    expected,
    status,
    reason,
    target_loaded: targetLoaded,
    loaded_skills: evidence.loadedSkills,
    read_paths: evidence.readPaths,
    session_files: evidence.sessionFiles,
    transcript_sha256: evidence.transcriptSha256,
    assistant_turns: evidence.assistantTurns,
    final_text: evidence.finalText,
    duration_ms: result.durationMs,
    exit_code: result.code,
    signal: result.signal,
    timed_out: result.timedOut,
    container: containerName,
  };
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (true) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function summarize(rows, probeResults, mechanisms) {
  const bySkill = rows.map((row) => {
    const probes = {};
    for (const probe of probeResults.filter((item) => item.skill === row.skill)) probes[probe.probe] = probe;
    const positive = probes.positive;
    const nearMiss = probes.near_miss;
    const exclusion = probes.exclusion;
    return {
      skill: row.skill,
      intent: row.intent,
      probes: { positive, near_miss: nearMiss, exclusion },
      all_correct:
        positive?.status === "pass" && nearMiss?.status === "pass" && exclusion?.status === "pass",
    };
  });

  const allProbes = bySkill.flatMap((item) => Object.values(item.probes).filter(Boolean));
  return {
    bySkill,
    counts: {
      skills_total: bySkill.length,
      probes_total: allProbes.length,
      all_three_correct: bySkill.filter((item) => item.all_correct).length,
      positive_not_loaded: bySkill.filter((item) => item.probes.positive?.status === "fail").length,
      near_miss_loaded_target: bySkill.filter((item) => item.probes.near_miss?.target_loaded).length,
      exclusion_loaded_target: bySkill.filter((item) => item.probes.exclusion?.target_loaded).length,
      probe_errors: allProbes.filter((probe) => probe.status === "error").length,
      probes_passed: allProbes.filter((probe) => probe.status === "pass").length,
      probes_failed: allProbes.filter((probe) => probe.status === "fail").length,
      mechanisms_ok: mechanisms.ok,
    },
  };
}

function markdownTable(headers, rows) {
  const escape = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const lines = [`| ${headers.map(escape).join(" | ")} |`, `| ${headers.map(() => "---").join(" | ")} |`];
  for (const row of rows) lines.push(`| ${row.map(escape).join(" | ")} |`);
  return lines.join("\n");
}

function renderSummary(result) {
  const { image, model, mechanisms, summary, rows, generated_at: generatedAt, repo_commit: commit, command } = result;
  const counts = summary.counts;
  const lines = [];
  lines.push("# Behavioural skill trigger proof");
  lines.push("");
  lines.push(`Generated: ${generatedAt}`);
  lines.push(`Repository commit: \`${commit || "unknown"}\``);
  lines.push(`Command: \`${command}\``);
  lines.push("");
  lines.push("## Headline");
  lines.push("");
  lines.push(`- Skills probed: **${counts.skills_total}** (${counts.probes_total} probes)`);
  lines.push(`- Skills with all three probes correct: **${counts.all_three_correct}**`);
  lines.push(`- Positives that did not load the target: **${counts.positive_not_loaded}**`);
  lines.push(`- Near-misses that loaded the target anyway: **${counts.near_miss_loaded_target}**`);
  lines.push(`- Exclusions that did not hold: **${counts.exclusion_loaded_target}**`);
  lines.push(`- Probe errors (harness or infrastructure): **${counts.probe_errors}**`);
  lines.push(`- Mechanism checks: **${mechanisms.ok ? "all resolved" : "failed"}**`);
  lines.push("");
  lines.push("Agent coverage: **pi only**. OpenCode, Codex, and Claude Code are not covered by this harness. They need separate credentials, loaders, and transcript adapters, so they were not run rather than implied.");
  lines.push("");
  lines.push("## Image and model");
  lines.push("");
  lines.push(markdownTable(
    ["Item", "Pinned value"],
    [
      ["Base image", VERSIONS.baseImage],
      ["Built image", `${image.ref} (${image.platform || "unknown"}, ${image.id || "unknown"})`],
      ["pi", VERSIONS.pi],
      ["treehouse", VERSIONS.treehouse],
      ["no-mistakes", VERSIONS.noMistakes],
      ["chrome-devtools-axi", VERSIONS.chromeDevtoolsAxi],
      ["gh-axi", VERSIONS.ghAxi],
      ["lavish-axi", VERSIONS.lavishAxi],
      ["quota-axi", VERSIONS.quotaAxi],
      ["tasks-axi", VERSIONS.tasksAxi],
      ["Provider", model.provider],
      ["Model", model.id],
      ["Thinking", model.thinking],
    ],
  ));
  lines.push("");
  lines.push("## Mechanism owners inside the container");
  lines.push("");
  lines.push(markdownTable(
    ["Check", "Exit", "Result", "Output"],
    mechanisms.rows.map((row) => [row.id, row.exit_code, row.ok ? "pass" : "FAIL", row.output || row.reason]),
  ));
  lines.push("");
  lines.push("## Matrix");
  lines.push("");
  lines.push(markdownTable(
    ["Skill", "Positive", "Near-miss", "Exclusion", "Loaded on positive", "Loaded on near-miss", "Loaded on exclusion"],
    summary.bySkill.map((item) => [
      item.skill,
      item.probes.positive?.status || "error",
      item.probes.near_miss?.status || "error",
      item.probes.exclusion?.status || "error",
      (item.probes.positive?.loaded_skills || []).join(", ") || "none",
      (item.probes.near_miss?.loaded_skills || []).join(", ") || "none",
      (item.probes.exclusion?.loaded_skills || []).join(", ") || "none",
    ]),
  ));
  lines.push("");
  lines.push("## Non-passing probes");
  lines.push("");

  const nonPassing = summary.bySkill.flatMap((item) =>
    Object.values(item.probes)
      .filter((probe) => probe && probe.status !== "pass")
      .map((probe) => ({ ...probe, row: rows.find((row) => row.skill === item.skill) })),
  );

  if (nonPassing.length === 0) {
    lines.push("None.");
  } else {
    for (const probe of nonPassing) {
      lines.push(`### ${probe.skill}: ${probe.probe} (${probe.status})`);
      lines.push("");
      lines.push(`- Prompt: ${probe.prompt}`);
      lines.push(`- Expected: ${probe.expected}`);
      lines.push(`- Loaded skills: ${probe.loaded_skills.join(", ") || "none"}`);
      lines.push(`- Reason: ${probe.reason || "see transcript"}`);
      if (probe.probe === "exclusion" && probe.row?.exclusion_source) {
        lines.push(`- Stated exclusion: ${probe.row.exclusion_source} - "${probe.row.exclusion_phrase}"`);
      }
      if (probe.final_text) lines.push(`- Final reply: ${probe.final_text.replace(/\s+/g, " ").slice(0, 500)}`);
      lines.push("");
    }
  }

  const noted = rows.filter((row) => row.exclusion_note);
  if (noted.length > 0) {
    lines.push("## Exclusion notes");
    lines.push("");
    for (const row of noted) {
      lines.push(`- ${row.skill}: ${row.exclusion_note}`);
    }
    lines.push("");
  }

  lines.push("## Reproduce");
  lines.push("");
  lines.push("```bash");
  lines.push("npm ci");
  lines.push("export PROOF_PI_API_KEY=...");
  lines.push(`export PROOF_PI_BASE_URL=${result.model.base_url}`);
  lines.push(`export PROOF_PI_MODEL=${result.model.id}`);
  lines.push(`export PROOF_PI_PROVIDER=${result.model.provider}`);
  lines.push(command);
  lines.push("```");
  lines.push("");
  lines.push("## Triage");
  lines.push("");
  lines.push("- A `fail` is a skill trigger finding. The model answered but the target skill was not loaded on a positive, or it was loaded on a near-miss or exclusion.");
  lines.push("- An `error` is a harness or infrastructure finding first. Check the container timeout, exit code, model endpoint, and the raw transcript before treating it as a skill defect.");
  lines.push("- A positive that returns `LOADED: NONE` with a valid transcript is a skill finding, not a harness error.");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(USAGE);
    return;
  }

  const rows = loadMatrix(options);
  if (options.dryRun) {
    for (const row of rows) {
      console.log(`${row.skill}`);
      console.log(`  positive:  ${row.positive}`);
      console.log(`  near-miss: ${row.near_miss}`);
      console.log(`  exclusion: ${row.exclusion}`);
    }
    return;
  }

  const config = readModelConfig();

  const docker = await runCommand("docker", ["version", "--format", "{{.Server.Version}}"], { timeoutMs: 30000 });
  if (docker.code !== 0) {
    throw new Error(`Docker is not available: ${docker.stderr.trim() || docker.error}`);
  }

  if (!options.skipBuild) await buildImage(options);
  const image = await inspectImage(options.image);

  const temporaryWorkDir = !options.workDir;
  if (temporaryWorkDir) {
    options.workDir = await fsp.mkdtemp(path.join(os.tmpdir(), "em-skills-proof-"));
  } else {
    await fsp.mkdir(options.workDir, { recursive: true });
  }

  const runId = digest(`${options.workDir}:${Date.now()}`).slice(0, 8);
  console.log(`Work directory: ${options.workDir}`);
  console.log(`Running ${rows.length * 3} probes with ${options.jobs} containers in parallel`);

  const mechanisms = await checkMechanisms(options);
  console.log(`Mechanisms: ${mechanisms.ok ? "all resolved" : "FAILED"}`);

  await checkProbeInputs(options, rows.map((row) => row.skill), runId);
  console.log("Probe inputs: readable by uid 1001");

  const jobs = [];
  for (const row of rows) {
    for (const [kind, prompt] of [
      ["positive", row.positive],
      ["near_miss", row.near_miss],
      ["exclusion", row.exclusion],
    ]) {
      jobs.push({ row, kind, prompt });
    }
  }

  let completed = 0;
  const probeResults = await mapLimit(jobs, options.jobs, async (job) => {
    const result = await runProbe(job.row, job.kind, job.prompt, options, config, runId);
    completed += 1;
    console.log(
      `[${String(completed).padStart(3, " ")}/${jobs.length}] ${job.row.skill} ${job.kind}: ${result.status}` +
        (result.loaded_skills.length > 0 ? ` (loaded: ${result.loaded_skills.join(", ")})` : ""),
    );
    return result;
  });

  const summary = summarize(rows, probeResults, mechanisms);
  const generatedAt = new Date().toISOString();
  let commit = null;
  try {
    commit = execFileSync("git", ["-C", REPO, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    // The proof is still useful outside a git checkout.
  }

  const outputRelative = path.relative(REPO, options.output);
  const recordedOutput = outputRelative && !outputRelative.startsWith("..") ? outputRelative : options.output;
  const command = [
    "node proof/run.mjs",
    `--jobs ${options.jobs}`,
    `--timeout ${options.timeout}`,
    options.skills ? `--skills ${options.skills.join(",")}` : null,
    options.image !== DEFAULT_IMAGE ? `--image ${options.image}` : null,
    options.skipBuild ? "--skip-build" : null,
    `--output ${recordedOutput}`,
  ]
    .filter(Boolean)
    .join(" ");

  const result = {
    schema: 1,
    generated_at: generatedAt,
    repo_commit: commit,
    command,
    image: { ref: options.image, ...image, base: VERSIONS.baseImage },
    versions: VERSIONS,
    model: {
      provider: config.provider,
      id: config.model,
      api: config.api,
      base_url: config.baseUrl,
      thinking: config.thinking,
      context_window: config.contextWindow,
      max_tokens: config.maxTokens,
    },
    agents: { covered: ["pi"], not_covered: ["opencode", "codex", "claude-code"] },
    mechanisms,
    summary,
    rows,
    probes: probeResults,
  };

  await fsp.mkdir(options.output, { recursive: true });
  await fsp.writeFile(path.join(options.output, "matrix.json"), `${JSON.stringify(result, null, 2)}\n`);
  await fsp.writeFile(path.join(options.output, "summary.md"), renderSummary(result));

  console.log("");
  console.log(`Skills with all three probes correct: ${summary.counts.all_three_correct}/${summary.counts.skills_total}`);
  console.log(`Positives that did not load: ${summary.counts.positive_not_loaded}`);
  console.log(`Near-misses that loaded the target: ${summary.counts.near_miss_loaded_target}`);
  console.log(`Exclusions that did not hold: ${summary.counts.exclusion_loaded_target}`);
  console.log(`Probe errors: ${summary.counts.probe_errors}`);
  console.log(`Results: ${path.join(options.output, "matrix.json")}`);
  console.log(`Summary: ${path.join(options.output, "summary.md")}`);

  if (temporaryWorkDir) {
    await fsp.rm(options.workDir, { recursive: true, force: true });
    console.log("Raw transcripts removed; use --work-dir to retain them.");
  } else {
    console.log(`Raw transcripts kept in: ${options.workDir}`);
  }

  if (options.strict && (summary.counts.probe_errors > 0 || summary.counts.all_three_correct !== summary.counts.skills_total || !mechanisms.ok)) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`proof: ${error.message}`);
  process.exitCode = 1;
});
