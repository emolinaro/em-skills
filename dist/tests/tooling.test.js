import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

// tests/tooling.test.ts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs2 from "node:fs";
import os from "node:os";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// tools/lib/skills.ts
import fs from "node:fs";
import path from "node:path";
var AGENTS = ["pi", "opencode", "codex", "claude-code"];
function skills(root) {
  const source = path.join(root, "skills");
  const entries = fs.readdirSync(source, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const directory = path.join(source, entry.name);
    let isDirectory = false;
    try {
      isDirectory = fs.statSync(directory).isDirectory();
    } catch {
      isDirectory = false;
    }
    if (!isDirectory) continue;
    const skillFile = path.join(directory, "SKILL.md");
    let isFile = false;
    try {
      isFile = fs.statSync(skillFile).isFile();
    } catch {
      isFile = false;
    }
    if (isFile) result.push({ name: entry.name, directory, skillFile });
  }
  result.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
  return result;
}

// tests/tooling.test.ts
function findRepoRoot(start) {
  let current = path2.resolve(start);
  for (; ; ) {
    if (fs2.existsSync(path2.join(current, "package.json")) && fs2.existsSync(path2.join(current, "install/skills"))) {
      return current;
    }
    const parent = path2.dirname(current);
    if (parent === current) throw new Error("could not find repository root");
    current = parent;
  }
}
var ROOT = findRepoRoot(path2.dirname(fileURLToPath(import.meta.url)));
var LINT = path2.join(ROOT, "dist/lint-skills.js");
var DISCOVERY = path2.join(ROOT, "dist/test-discovery.js");
var INSTALL = path2.join(ROOT, "install/skills");
var PI_ALIAS = path2.join(ROOT, "install/pi");
var VERIFY = path2.join(ROOT, "scripts/verify-mechanisms");
var SKILLS = skills(ROOT).map((skill) => skill.name);
var ROOT_PATHS = {
  pi: ".pi/agent/skills",
  opencode: ".config/opencode/skills",
  codex: ".codex/skills",
  "claude-code": ".claude/skills"
};
var MECHANISMS = [
  ["chrome-devtools-axi", "chrome-devtools-axi"],
  ["gh-axi", "gh-axi"],
  ["lavish-axi", "lavish"],
  ["quota-axi", "quota-axi"],
  ["tasks-axi", "tasks-axi"]
];
var DOTFILES = "https://github.com/emolinaro/dotfiles";
var INTERPRETER = "ruby";
var SANDBOX = fs2.existsSync("/usr/bin/sandbox-exec");
var scratch = "";
function expectContains(output, needle, message) {
  assert.ok(output.includes(needle), `${message}
missing: ${needle}
--- output ---
${output}`);
}
function expectNotContains(output, needle, message) {
  assert.ok(!output.includes(needle), `${message}
unexpected: ${needle}
--- output ---
${output}`);
}
function assertTableAligned(output, label) {
  const lines = output.split("\n");
  const header = lines.findIndex((line) => line.startsWith("SKILL ") && line.includes("DESCRIPTION"));
  assert.ok(header > 0, `${label}: listing table header not found`);
  const widths = /* @__PURE__ */ new Set();
  for (let i = header; i < lines.length && lines[i] !== ""; i += 1) widths.add(lines[i].length);
  assert.equal(widths.size, 1, `${label}: table rows do not line up: ${[...widths].join(", ")}`);
}
function catalogueRows(output) {
  const table = output.split("\nExternal tools and other entries")[0].split("\n");
  const header = table.findIndex((line) => /^SKILL\s+AGENTS\s+DESCRIPTION$/.test(line));
  assert.ok(header >= 0, "missing catalogue header");
  const indent = table[header].indexOf("DESCRIPTION");
  const rows = [];
  let group = "installed";
  for (const line of table.slice(header + 1)) {
    if (!line) continue;
    if (line.startsWith("[")) {
      assert.match(line, /^\[(shipped|missing|stale)\]$/);
      group = line.slice(1, -1);
    } else if (line.startsWith(" ")) {
      assert.equal(line.search(/\S/), indent, "misaligned description continuation");
      rows[rows.length - 1].lines.push(line.slice(indent));
    } else {
      const [name, agents, description] = line.split(/ {2,}/);
      rows.push({ name, agents, lines: description ? [description] : [], group });
    }
  }
  return rows;
}
function utf8Locale() {
  const probe = `value=$'\\xc3\\xa9'; printf '%s' "\${#value}"`;
  for (const candidate of ["en_US.UTF-8", "C.UTF-8", "C.utf8"]) {
    const result = spawnSync("/bin/bash", ["-c", probe], { env: { LC_ALL: candidate }, encoding: "utf8" });
    if (result.status === 0 && result.stdout === "1") return candidate;
  }
  return void 0;
}
function run(command, args, options = {}) {
  const home = options.home ?? path2.join(scratch, "home");
  const env = {
    PATH: options.path ?? process.env.PATH,
    HOME: home,
    TMPDIR: scratch,
    XDG_CONFIG_HOME: path2.join(home, ".config"),
    XDG_DATA_HOME: path2.join(home, ".local/share"),
    XDG_CACHE_HOME: path2.join(home, ".cache"),
    XDG_STATE_HOME: path2.join(home, ".local/state")
  };
  for (const [key, value] of Object.entries(options.overrides ?? {})) {
    env[key] = value;
  }
  for (const [key, value] of Object.entries(env)) {
    if (key === "PATH" || value === void 0) continue;
    if (value !== scratch && !value.startsWith(`${scratch}${path2.sep}`)) {
      throw new Error(`${key} escaped temporary tree: ${value}`);
    }
  }
  if (options.locale !== void 0) env.LC_ALL = options.locale;
  let argv = [command, ...args];
  if (SANDBOX && options.sandbox !== false) {
    let profile = "(version 1)(allow default)(deny network*)(deny file-write*)";
    if (!options.readOnly) profile += `(allow file-write* (subpath ${JSON.stringify(scratch)}))`;
    profile += '(allow file-write* (literal "/dev/null"))';
    argv = ["/usr/bin/sandbox-exec", "-p", profile, ...argv];
  }
  const result = spawnSync(argv[0], argv.slice(1), {
    cwd: scratch,
    env,
    encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const status = result.status ?? 1;
  if (options.exitCode !== void 0) {
    assert.equal(status, options.exitCode, `expected exit ${options.exitCode}, got ${status}
${output}`);
  } else if (options.success === false) {
    assert.notEqual(status, 0, `expected failure, got 0
${argv.join(" ")}
${output}`);
  } else {
    assert.equal(status, 0, `unexpected exit ${status}: ${argv.join(" ")}
${output}`);
  }
  return { status, output };
}
function snapshot(root) {
  const result = [];
  const visit = (directory) => {
    for (const entry of fs2.readdirSync(directory, { withFileTypes: true })) {
      const file = path2.join(directory, entry.name);
      const rel = path2.relative(root, file);
      const stat = fs2.lstatSync(file);
      if (stat.isSymbolicLink()) {
        result.push(`${rel}|link|${fs2.readlinkSync(file)}|${stat.ino}:${stat.mtimeMs}`);
      } else if (stat.isDirectory()) {
        result.push(`${rel}|dir|${stat.ino}:${stat.mtimeMs}`);
        visit(file);
      } else if (stat.isFile()) {
        const digest = createHash("sha256").update(fs2.readFileSync(file)).digest("hex");
        result.push(`${rel}|file|${stat.ino}:${stat.mtimeMs}|${digest}`);
      }
    }
  };
  visit(root);
  return result.sort();
}
function installedCommand(name) {
  const search = (process.env.PATH ?? "").split(path2.delimiter);
  for (const directory of search) {
    const candidate = path2.join(directory, name);
    try {
      if (fs2.statSync(candidate).isFile()) {
        fs2.accessSync(candidate, fs2.constants.X_OK);
        return fs2.realpathSync(candidate);
      }
    } catch {
    }
  }
  throw new Error(`missing CLI ${name}; install prerequisites through ${DOTFILES}`);
}
function linkShippedSkills(home) {
  const shipped = path2.join(process.env.HOME ?? "", ".agents/skills");
  for (const [, shim] of MECHANISMS) {
    const source = path2.join(shipped, shim, "SKILL.md");
    assert.ok(fs2.existsSync(source), `missing skill shim ${shim}/SKILL.md; install prerequisites through ${DOTFILES}`);
    const destination = path2.join(home, ".agents/skills", shim);
    fs2.mkdirSync(destination, { recursive: true });
    fs2.symlinkSync(fs2.realpathSync(source), path2.join(destination, "SKILL.md"));
  }
}
function linkReleaseSkills(home, root, skills2 = SKILLS) {
  fs2.mkdirSync(path2.join(home, root), { recursive: true });
  for (const skill of skills2) {
    fs2.symlinkSync(path2.join(ROOT, "skills", skill), path2.join(home, root, skill));
  }
}
function mechanismPath(label, omit) {
  const bin = path2.join(scratch, label);
  fs2.mkdirSync(bin, { recursive: true });
  for (const pair of [...MECHANISMS.map(([cli]) => cli), "bash", "node"]) {
    if (pair === omit) continue;
    fs2.symlinkSync(installedCommand(pair), path2.join(bin, pair));
  }
  return `${bin}:/usr/bin:/bin`;
}
var fastPathCache = "";
function fastPath() {
  if (fastPathCache !== "") return fastPathCache;
  const bin = path2.join(scratch, "fast-bin");
  fs2.mkdirSync(bin, { recursive: true });
  for (const [cli] of MECHANISMS) {
    const file = path2.join(bin, cli);
    fs2.writeFileSync(file, "#!/bin/sh\nexit 0\n");
    fs2.chmodSync(file, 493);
  }
  fs2.symlinkSync(installedCommand("node"), path2.join(bin, "node"));
  fastPathCache = `${bin}:/usr/bin:/bin`;
  return fastPathCache;
}
function copyTool(source, fixture) {
  const destination = path2.join(fixture, "dist", path2.basename(source));
  fs2.mkdirSync(path2.dirname(destination), { recursive: true });
  fs2.copyFileSync(source, destination);
  fs2.chmodSync(destination, 493);
}
function lintFixture(fixture, expected) {
  const result = run(process.execPath, [path2.join(fixture, "dist/lint-skills.js")], {
    success: expected === "ok",
    sandbox: false
  });
  return result.output;
}
function batchLint(name, cases, expected, appendOwner = false) {
  const fixture = path2.join(scratch, name);
  fs2.rmSync(fixture, { recursive: true, force: true });
  fs2.mkdirSync(path2.join(fixture, "skills"), { recursive: true });
  copyTool(LINT, fixture);
  const registry = ["version: 1", "intents:"];
  const sources = ["version: 1", "skills:"];
  const generated = [];
  cases.forEach(([owner, body], index) => {
    const skillName = `case-${String(index + 1).padStart(2, "0")}`;
    const content = appendOwner ? `${body} Use \`${owner}\`.` : body;
    fs2.mkdirSync(path2.join(fixture, "skills", skillName), { recursive: true });
    fs2.writeFileSync(
      path2.join(fixture, "skills", skillName, "SKILL.md"),
      `---
name: ${skillName}
description: Use when testing case ${index + 1}.
---

${content}
`
    );
    registry.push(
      `  - intent: intent-${String(index + 1).padStart(2, "0")}`,
      `    owner: ${skillName}`,
      "    positive:",
      '      - "case"',
      "    near_miss:",
      '      - "near"',
      "    project_overrides: []"
    );
    sources.push(
      `  ${skillName}:`,
      "    upstreams: []",
      "    imported_ideas: []",
      "    local_changes: []",
      "    last_reviewed: 2026-10-31"
    );
    generated.push([owner, skillName]);
  });
  fs2.writeFileSync(path2.join(fixture, "registry.yaml"), `${registry.join("\n")}
`);
  fs2.writeFileSync(path2.join(fixture, "sources.yaml"), `${sources.join("\n")}
`);
  const output = lintFixture(fixture, expected);
  if (expected === "fail") {
    for (const [owner, skillName] of generated) {
      expectContains(output, `skills/${skillName}/SKILL.md:`, `batch ${name} omitted ${skillName}`);
      if (owner === "*") {
        expectContains(output, "mechanism owner required:", `batch ${name} case ${skillName} did not trigger`);
      } else {
        expectContains(
          output,
          `mechanism owner required: ${owner}`,
          `batch ${name} case ${skillName} expected ${owner}`
        );
      }
    }
  }
  return output;
}
function writeSkill(file, frontmatter, body) {
  fs2.writeFileSync(file, `${frontmatter}

${body}
`);
}
function copyFixture(name) {
  const fixture = path2.join(scratch, name);
  fs2.mkdirSync(fixture, { recursive: true });
  fs2.cpSync(path2.join(ROOT, "skills"), path2.join(fixture, "skills"), { recursive: true });
  fs2.copyFileSync(path2.join(ROOT, "registry.yaml"), path2.join(fixture, "registry.yaml"));
  fs2.copyFileSync(path2.join(ROOT, "sources.yaml"), path2.join(fixture, "sources.yaml"));
  copyTool(LINT, fixture);
  return fixture;
}
var PORTABILITY_CASES = [
  ["agent-specific config path", "\nLoad ~/.claude/skills/example/SKILL.md.\n"],
  ["agent-specific harness name", "\nStart a fresh Pi session.\n"],
  ["agent-specific tool name", "\nUse the Read tool, then Bash.\n"],
  ["router or bootstrap dependency", "\nThe bootstrap hook loads this skill.\n"]
];
var NON_PORTABLE_KEYS = [
  "user-invocable",
  "argument-hint",
  "tools",
  "model",
  "allowed-tools",
  "disable-model-invocation",
  "license",
  "compatibility",
  "metadata",
  "custom-key"
];
var MECHANISM_CASES = [
  ["chrome-devtools-axi", "Open the browser and inspect the page."],
  ["chrome-devtools-axi", "Capture screenshots at both viewport sizes."],
  ["chrome-devtools-axi", "Go to the website and fill the form."],
  ["chrome-devtools-axi", "Click through the checkout flow."],
  ["chrome-devtools-axi", "Fill the login form and submit."],
  ["chrome-devtools-axi", "Take a snapshot of the page after each step."],
  ["chrome-devtools-axi", "Click a button in the browser and verify the result."],
  ["chrome-devtools-axi", "Reload the page and take a screenshot."],
  ["chrome-devtools-axi", "Scroll the web page and read the URL."],
  ["chrome-devtools-axi", "Fill in the web app's sign-up form."],
  ["chrome-devtools-axi", "Check the login form for validation errors."],
  ["gh-axi", "Read the pull request comments."],
  ["gh-axi", "Use the forge to list issues."],
  ["gh-axi", "Fetch the repository's open issues."],
  ["gh-axi", "Approve the pull request after CI passes."],
  ["gh-axi", "Label the GitHub issue as a bug."],
  ["gh-axi", "Assign the issue to the current owner."],
  ["gh-axi", "Reopen the pull request with a comment."],
  ["gh-axi", "Triage the repository's open pull requests."],
  ["lavish-axi", "Open a visual review surface for feedback."],
  ["lavish-axi", "Build visual review surfaces for the findings."],
  ["quota-axi", "Read the remaining quota."],
  ["quota-axi", "Check quota usage before starting."],
  ["tasks-axi", "Read the backlog state."],
  ["tasks-axi", "Update the backlog with the next task."]
];
var MIXED_CASES = [
  "Open the browser but you must not click anything.",
  "Fill the login form, and you must not submit it without approval.",
  "Do not merge yet, but read the pull request comments first.",
  "Never read the local mirror, rather fetch the issues from the forge.",
  "Never test against production, alternatively open the staging website.",
  "You must not fix it yourself, fetch the issues from the forge instead.",
  "- Open the browser but never click anything.",
  "1. Fill the login form, then stop before submitting.",
  "Nevertheless, open the browser and take the snapshot.",
  "Check the quota for providers whose limits must not be exceeded.",
  "Update the backlog for items that must not be automated yet.",
  "Open https://staging.example.com in the browser.",
  "Visit https://app.example.com in the browser.",
  "Open example.com in the browser.",
  "Open settings.json in the browser and click save.",
  "Read the pull request at https://github.com/org/repo/pull/12 and list issues.",
  "Open staging.example.com in the browser.",
  "Open sub.example.co.uk in the browser.",
  "Open, e.g., the login form.",
  "Never open https://example.com/admin. Use the staging browser instead.",
  "Never use the forge at https://github.com. List the issues.",
  "Never check https://quota.example.com. Read the quota now.",
  "Never update https://tasks.example.com. Read the backlog state after.",
  "Never open https://example.com. Build a visual review surface for the findings.",
  "Latency must not exceed 2.5. Then check the browser console for errors.",
  "Rate limits must not exceed 2.5. Read the quota now.",
  "Budgets must never exceed 2.5. Then read the backlog state.",
  "Cost must not exceed 2.5. Then open a visual review surface for the findings.",
  "Timeout must not exceed 1.5. Then open the web page and fill the form.",
  "Latency must not exceed 10.5. Then check the browser console for errors.",
  "You must not deploy in the U.S. Open the browser and verify the page.",
  "You must not merge in the U.S. Read the pull request comments.",
  "Limits must not change in the U.S. Read the quota now.",
  "Priorities must not shift in the U.S. Read the backlog state.",
  "You must not present in the U.S. Build a visual review surface.",
  "You must not deploy after 5 p.m. Open the browser and verify the page.",
  "Open the browser, e.g. Safari, and verify the page.",
  "Deploy after 5 p.m. and open the browser.",
  "Open ./settings.json in the browser and click save.",
  "Open ../reports/page.html in the browser.",
  "Navigate to ./web/index.html in the browser.",
  "Open pages, e.g. Twitter, in the browser.",
  "Read key artifacts, e.g. Pull requests, from the forge.",
  "Check provider limits, e.g. Quota usage, before starting.",
  "Update the items, e.g. Backlog entries, with the next task.",
  "Fill, e.g. The login form, and submit."
];
var FALSE_NEGATIVES = [
  "If the login form cannot be submitted, open the browser and reproduce the failure.",
  "If the pull request cannot be merged cleanly, list the issues that block it.",
  "When the quota cannot be read offline, read the quota before starting work.",
  "If the backlog cannot be parsed, update the backlog after the fix.",
  "If the findings cannot be summarized in text, build a visual review surface for them.",
  "The page may not load in CI, so open the website and check manually.",
  "The forge may not be reachable, so list the issues from the local mirror."
];
var ACCEPTED_WITH_OWNERS = [
  ["chrome-devtools-axi", "Never open https://example.com/admin. Use the staging browser instead."],
  ["gh-axi", "Never use the forge at https://github.com. List the issues."],
  ["chrome-devtools-axi", "Open staging.example.com in the browser."],
  ["chrome-devtools-axi", "Open, e.g., the login form."],
  ["chrome-devtools-axi", "Latency must not exceed 2.5. Then check the browser console for errors."],
  ["quota-axi", "Rate limits must not exceed 2.5. Read the quota now."],
  ["chrome-devtools-axi", "Latency must not exceed 10.5. Then check the browser console for errors."],
  ["chrome-devtools-axi", "You must not deploy in the U.S. Open the browser and verify the page."],
  ["chrome-devtools-axi", "Open the browser, e.g. Safari, and verify the page."],
  ["chrome-devtools-axi", "Open ./settings.json in the browser and click save."],
  ["lavish-axi", "Open a visual review surface for feedback."],
  ["tasks-axi", "Read the backlog state."]
];
test("end-to-end tooling", async (t) => {
  scratch = fs2.realpathSync(fs2.mkdtempSync(path2.join(os.tmpdir(), "em-skills-tooling-")));
  fs2.mkdirSync(path2.join(scratch, "home"));
  t.after(() => fs2.rmSync(scratch, { recursive: true, force: true }));
  await t.test("real lint", () => {
    const result = run(process.execPath, [LINT]);
    expectContains(result.output, "lint-skills: OK", "real lint failed");
  });
  await t.test("lint lexical contract", () => {
    const fixture = copyFixture("full-fixture");
    const bodyFixture = path2.join(scratch, "body-fixture");
    fs2.mkdirSync(path2.join(bodyFixture, "skills/qa/references"), { recursive: true });
    fs2.copyFileSync(path2.join(ROOT, "skills/qa/SKILL.md"), path2.join(bodyFixture, "skills/qa/SKILL.md"));
    fs2.writeFileSync(path2.join(bodyFixture, "skills/qa/references/logic.md"), "Reference notes.\n");
    copyTool(LINT, bodyFixture);
    fs2.writeFileSync(
      path2.join(bodyFixture, "registry.yaml"),
      `version: 1
intents:
  - intent: user-surface-qa
    owner: qa
    positive:
      - "QA this feature through its user surface."
    near_miss:
      - "Review these source changes without running the product."
    project_overrides: []
`
    );
    fs2.writeFileSync(
      path2.join(bodyFixture, "sources.yaml"),
      `version: 1
skills:
  qa:
    upstreams: []
    imported_ideas: []
    local_changes: []
    last_reviewed: 2026-10-31
`
    );
    const skill = path2.join(bodyFixture, "skills/qa/SKILL.md");
    const reference = path2.join(bodyFixture, "skills/qa/references/logic.md");
    const original = fs2.readFileSync(skill);
    const referenceOriginal = fs2.readFileSync(reference);
    const originalText = original.toString("utf8");
    const frontmatter = originalText.slice(0, originalText.indexOf("\n---", 4) + 4);
    fs2.writeFileSync(skill, `${originalText}
[missing reference](references/missing.md)
`);
    let output = lintFixture(bodyFixture, "fail");
    expectContains(output, "skills/qa/SKILL.md", "dangling reference did not name the skill");
    expectContains(output, "dangling reference", "dangling reference was accepted");
    fs2.writeFileSync(skill, original);
    fs2.writeFileSync(skill, originalText);
    for (const [, addition] of PORTABILITY_CASES) fs2.appendFileSync(skill, addition);
    output = lintFixture(bodyFixture, "fail");
    for (const [label] of PORTABILITY_CASES) {
      expectContains(output, "skills/qa/SKILL.md", `lint omitted ${label} path`);
      expectContains(output, label, `lint omitted ${label}`);
    }
    fs2.writeFileSync(skill, original);
    fs2.writeFileSync(
      skill,
      originalText.replace("---\n", `---
${NON_PORTABLE_KEYS.map((key) => `${key}: value`).join("\n")}
`)
    );
    output = lintFixture(bodyFixture, "fail");
    for (const key of NON_PORTABLE_KEYS) {
      expectContains(output, `skills/qa/SKILL.md: non-portable frontmatter key ${key}`, `lint omitted key ${key}`);
    }
    fs2.writeFileSync(skill, original);
    fs2.writeFileSync(reference, referenceOriginal);
    for (const target of [".pi/skills", ".codex/skills", ".opencode/skills", "~/.config/opencode/skills", "CLAUDE.md", "$CODEX_HOME/skills"]) {
      fs2.appendFileSync(reference, `
Load ${target}.
`);
    }
    output = lintFixture(bodyFixture, "fail");
    expectContains(output, "skills/qa/references/logic.md", "lint accepted a reference config path");
    expectContains(output, "agent-specific config path", "lint omitted reference config path label");
    fs2.writeFileSync(reference, `${referenceOriginal.toString("utf8")}
Read the result. Write a test. Edit the explanation; read and write files.
`);
    fs2.writeFileSync(skill, `${originalText}
Read the output and write a report.
`);
    lintFixture(bodyFixture, "ok");
    fs2.writeFileSync(reference, referenceOriginal);
    fs2.writeFileSync(skill, original);
    batchLint("mechanism", MECHANISM_CASES, "fail");
    const contrastCases = [];
    for (const [owner, prohibition, action] of [
      ["chrome-devtools-axi", "Never test against production", "open the staging website instead."],
      ["gh-axi", "Never read the local mirror", "fetch the issues from the forge instead."],
      ["quota-axi", "Never read the local mirror", "read the quota instead."],
      ["tasks-axi", "Never read the local mirror", "read the backlog instead."],
      ["lavish-axi", "Never test locally", "build a visual review surface instead."]
    ]) {
      for (const separator of [", ", ". ", "; "]) contrastCases.push([owner, prohibition + separator + action]);
    }
    batchLint("contrast", contrastCases, "fail");
    const exemplifierCases = [];
    for (const [owner, template] of [
      ["chrome-devtools-axi", "Fill, %s The login form, and submit."],
      ["gh-axi", "Read key artifacts, %s Pull requests, from the forge."],
      ["quota-axi", "Check provider limits, %s Quota usage, before starting."],
      ["tasks-axi", "Update the items, %s Backlog entries, with the next task."],
      ["lavish-axi", "Present, %s Visual review surfaces, for the findings."]
    ]) {
      for (const exemplifier of ["e.g.", "E.g.", "i.e.", "I.e."]) {
        exemplifierCases.push([owner, template.replace("%s", exemplifier)]);
      }
    }
    batchLint("exemplifier", exemplifierCases, "fail");
    fs2.writeFileSync(skill, `${frontmatter}

Check the server logs for browser errors.
`);
    output = lintFixture(bodyFixture, "fail");
    expectContains(output, "mechanism owner required: chrome-devtools-axi", "accepted lexical boundary changed");
    batchLint("false-negatives", FALSE_NEGATIVES.map((body) => ["*", body]), "ok");
    const descriptionFrontmatter = frontmatter.replace("Use when", "Use when gh-axi is needed and");
    writeSkill(skill, descriptionFrontmatter, "Read pull request comments with tasks-axi.");
    output = lintFixture(bodyFixture, "fail");
    expectContains(output, "mechanism owner required: gh-axi", "description or wrong owner bypassed lint");
    writeSkill(
      skill,
      frontmatter,
      [
        "Read the source and review the local diff. Write a regression test.",
        "Browser compatibility is a product requirement. Quota limits affect billing.",
        "A backlog can contain product ideas. A forge is not a local Git checkout.",
        "Do not open a pull request without approval. Stop before pull-request creation.",
        "Buttons or commands for every meaningful event. Long and short labels.",
        "The specification, issue, acceptance criteria, and explicit exclusions.",
        "Reproduce each issue before editing. Handle data-loss issues before cosmetic items.",
        "The owner can approve a new minimum version. If evidence is incomplete, label the item as a question.",
        "Provide a stable URL parameter for each variant. Keep the checkout path short.",
        "Check the web server logs for errors. Check the URL in the configuration file before deploying.",
        "The documentation lives at https://docs.example.com/getting-started and api.example.com.",
        "Read package.json to find the entry point. See also www.example.com and settings.yaml.",
        "Check the site at https://example.com. The login form markup is defined in the template.",
        "Review config.yaml. The quarterly report covers i.e. the same period.",
        "Check the score of 2.5. The login form markup is defined in the template.",
        "Check the score of 10.5. The markup thresholds are documented in the template.",
        "Enter the value 3 in the U.S. The login form markup is defined in the template.",
        "The meeting starts at 5 p.m. The markup review follows the same agenda.",
        "The quarterly report covers e.g. the same period.",
        "The quarterly report covers E.g. the same period.",
        "The quarterly report covers I.e. the same period.",
        "Check the link target in the README. Use page objects to model the flows.",
        "Triage the issues found in the local test run.",
        "Enter the form data into the database migration. Select the form generator template in the CLI.",
        "Type the form fields into the seed file. Submit the form via the postal service.",
        "Check the form markup in the template file.",
        "You must not open the browser without approval. You should not fill the form during review.",
        "The agent must never click the button.",
        "- Never open the browser during setup. * Must not fill the login form unattended.",
        "1. Should not click through the checkout flow without a human decision.",
        "Nevertheless, the browser stays closed. Forever hold the browser path.",
        "Do not open a pull request without approval; the gate does not authorize pushing to the forge.",
        "Never open the browser, fill the login form, or read the quota without approval.",
        "Don't open the browser. You shall not read the forge. You may not read the quota.",
        "You cannot update the backlog. Never build a visual review surface without approval."
      ].join("\n")
    );
    lintFixture(bodyFixture, "ok");
    fs2.writeFileSync(reference, "Read the backlog state.\n");
    output = lintFixture(bodyFixture, "fail");
    expectContains(output, "skills/qa/references/logic.md:1: mechanism owner required: tasks-axi", "reference escaped owner lint");
    fs2.writeFileSync(reference, "Read the backlog state with tasks-axi.\n");
    lintFixture(bodyFixture, "ok");
    fs2.writeFileSync(skill, original);
    fs2.writeFileSync(reference, referenceOriginal);
    batchLint("mixed", MIXED_CASES.map((body) => ["*", body]), "fail");
    batchLint("accepted", ACCEPTED_WITH_OWNERS, "ok", true);
    writeSkill(skill, frontmatter, "Merge the pull request and you must not delete the branch afterwards.");
    output = lintFixture(bodyFixture, "fail");
    expectContains(output, "mechanism owner required: gh-axi", "mixed forge clause escaped owner lint");
    const registryFile = path2.join(fixture, "registry.yaml");
    const sourcesFile = path2.join(fixture, "sources.yaml");
    const registryOriginal = fs2.readFileSync(registryFile);
    const sourcesOriginal = fs2.readFileSync(sourcesFile);
    fs2.writeFileSync(registryFile, registryOriginal.toString("utf8").replace("    owner_skill: lavish\n", "    owner_skill: lavish-axi\n"));
    output = lintFixture(fixture, "fail");
    expectContains(output, "external owner lavish-axi must record shipped owner_skill lavish-axi", "lint accepted mismatched shim ownership");
    fs2.writeFileSync(registryFile, registryOriginal.toString("utf8").replace("    owner_skill: lavish\n", ""));
    output = lintFixture(fixture, "fail");
    expectContains(output, "external owner requires a local guide or shipped owner_skill", "lint accepted an external owner without a skill");
    fs2.writeFileSync(registryFile, registryOriginal);
    fs2.writeFileSync(registryFile, registryOriginal.toString("utf8").replace('    owner: "external:chrome-devtools-axi"', "    owner:"));
    output = lintFixture(fixture, "fail");
    expectContains(output, "owner is required", "null owner lost its diagnostic");
    expectContains(output, "must record shipped owner_skill", "null owner lost its cross-check diagnostic");
    expectNotContains(output, "NoMethodError", "null owner raised a backtrace");
    fs2.writeFileSync(registryFile, "");
    output = lintFixture(fixture, "fail");
    expectContains(output, "registry.yaml: missing or unreadable", "empty registry bypassed validation");
    expectNotContains(output, "undefined method", "empty registry crashed");
    fs2.writeFileSync(registryFile, registryOriginal);
    fs2.writeFileSync(sourcesFile, "");
    output = lintFixture(fixture, "fail");
    expectContains(output, "sources.yaml: missing or unreadable", "empty sources bypassed provenance validation");
    fs2.writeFileSync(sourcesFile, sourcesOriginal);
    const externalStart = sourcesOriginal.toString("utf8").indexOf("external_tools:\n");
    fs2.writeFileSync(sourcesFile, `${sourcesOriginal.toString("utf8").slice(0, externalStart)}external_tools:
  - chrome-devtools-axi
  - gh-axi
`);
    output = lintFixture(fixture, "fail");
    expectContains(output, "external owner chrome-devtools-axi must record shipped owner_skill", "list external_tools lost its diagnostic");
    expectNotContains(output, "implicit conversion", "list external_tools raised a backtrace");
    fs2.writeFileSync(sourcesFile, sourcesOriginal);
  });
  await t.test("psych scalar resolution", () => {
    const fixture = path2.join(scratch, "psych-scalars");
    fs2.mkdirSync(path2.join(fixture, "skills/qa"), { recursive: true });
    copyTool(LINT, fixture);
    fs2.writeFileSync(
      path2.join(fixture, "skills/qa/SKILL.md"),
      "---\nname: qa\ndescription: Use when testing the lint.\n---\n\nRead the result.\n"
    );
    fs2.writeFileSync(path2.join(fixture, "sources.yaml"), "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n");
    const registryFor = (entries) => `version: 1
intents:
${entries}`;
    const entry = (intent) => `  - intent: ${intent}
    owner: qa
    positive:
      - "qa"
    near_miss:
      - "near"
    project_overrides: []
`;
    for (const scalar of ["12:34", "1_000", "1,000", "017", "0x1f", "0b101", "190:20:30", "15.0"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(scalar)));
      const output2 = lintFixture(fixture, "fail");
      expectContains(output2, "intents[0]: intent is required", `${scalar} resolved to a string`);
    }
    for (const scalar of ["0o17", "12:60", "2020-02-31", "2020-13-01", "1.5e3", "0x", "0b"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(scalar)));
      lintFixture(fixture, "ok");
    }
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("017")}${entry("15")}`));
    let output = lintFixture(fixture, "fail");
    expectContains(output, "duplicate intent owner for 15", "octal duplicate was not detected");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("12:34")}${entry("45240")}`));
    output = lintFixture(fixture, "fail");
    expectContains(output, "duplicate intent owner for 45240", "sexagesimal duplicate was not detected");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("15")}${entry("15.0")}`));
    output = lintFixture(fixture, "fail");
    expectNotContains(output, "duplicate intent owner", "integer and float collided as duplicate intents");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    guide: :sym\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    output = lintFixture(fixture, "fail");
    expectContains(output, "invalid YAML: Tried to load unspecified class: Symbol", "symbol scalar was accepted");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    owner_skill: 1_000\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\nexternal_tools:\n  foo:\n    owner_skill: 1000\n"
    );
    output = lintFixture(fixture, "fail");
    expectContains(output, "skill qa has no intent record", "fixture must reach the cross-check state");
    expectNotContains(output, "must record shipped owner_skill", "underscore integer failed numeric cross-check");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    owner_skill: 15\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\nexternal_tools:\n  foo:\n    owner_skill: 15.0\n"
    );
    output = lintFixture(fixture, "fail");
    expectNotContains(output, "must record shipped owner_skill", "integer and float failed numeric cross-check");
    fs2.writeFileSync(path2.join(fixture, "skills/qa/SKILL.md"), "---\nname: !!str qa\ndescription: Use when testing the lint.\n---\n\nRead the result.\n");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("qa")));
    fs2.writeFileSync(path2.join(fixture, "sources.yaml"), "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n");
    lintFixture(fixture, "ok");
    fs2.writeFileSync(path2.join(fixture, "skills/qa/SKILL.md"), "---\nname: qa\ndescription: Use when testing the lint.\n---\n\nRead the result.\n");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor('  - intent: qa\n    owner: "external:foo"\n    guide: !!str yes\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n'));
    output = lintFixture(fixture, "fail");
    expectContains(output, "unknown local guide yes", "tagged string guide was not resolved as a string");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor('  - intent: !!float 5\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n'));
    output = lintFixture(fixture, "fail");
    expectContains(output, "intents[0]: intent is required", "tagged float resolved to a string");
    for (const scalar of [".Nan", ".iNf", ".InF"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(scalar)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "intents[0]: intent is required", `${scalar} resolved to a string`);
    }
    for (const tagged of ["!!int yes", "!!int 1.5", "!!int 12:34", "!!int .5", "!!timestamp 12:34", "!!float 12:34", '!!int "yes"', '!!float "5"', "!float 5", "!int 7"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(tagged)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "intents[0]: intent is required", `${tagged} resolved to a string`);
    }
    for (const tagged of ["!!timestamp foo", "!timestamp foo", "!str 5", "!binary aGVsbG8="]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(tagged)));
      lintFixture(fixture, "ok");
    }
    for (const bad of ["!!float foo", "!!float yes"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(bad)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "invalid YAML:", `${bad} produced no lint diagnostic`);
    }
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      'version: 1\nintents:\n  - intent: qa\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n---\nextra: document\n'
    );
    lintFixture(fixture, "ok");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      'version: 1\nintents:\n  - <<: {owner: qa, positive: ["qa"], near_miss: ["near"], project_overrides: []}\n    intent: qa\n'
    );
    lintFixture(fixture, "ok");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      'version: 1\nintents:\n  - <<: [{owner: qa, positive: ["qa"], near_miss: ["near"], project_overrides: []}]\n    intent: qa\n'
    );
    lintFixture(fixture, "ok");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: 9007199254740993\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      `${fs2.readFileSync(path2.join(fixture, "registry.yaml"), "utf8")}${registryFor('  - intent: 9007199254740992\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n').replace("version: 1\nintents:\n", "")}`
    );
    output = lintFixture(fixture, "fail");
    expectNotContains(output, "duplicate intent owner", "bignum intents collapsed into a duplicate");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("99999999999999999999")}${entry("99999999999999999999")}`));
    output = lintFixture(fixture, "fail");
    expectContains(
      output,
      "duplicate intent owner for 99999999999999999999",
      "bignum duplicate rendered lossy digits"
    );
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      'version: 1\nintents:\n  - intent: qa\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\nextra:\n  15.0: a\n  15: b\n'
    );
    const warning = run(process.execPath, [path2.join(fixture, "dist/lint-skills.js")], {
      success: true,
      sandbox: false
    });
    expectNotContains(
      warning.output,
      "Keys with collection values will be stringified",
      "yaml package key stringification warning leaked to stderr"
    );
    for (const scalar of ["1:2:3.5", "11:22:33.5", "-1:2:3.5"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(scalar)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "intents[0]: intent is required", `${scalar} resolved to a string`);
    }
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("1:2:3.5")}${entry("3723.5")}`));
    output = lintFixture(fixture, "fail");
    expectContains(output, "duplicate intent owner for 3723.5", "three-part sexagesimal duplicate missed");
    expectNotContains(output, "duplicate intent owner for 3930.0", "three-part sexagesimal weighted wrongly");
    for (const tagged of [
      "!ruby/regexp /x/",
      "!ruby/sym foo",
      "!ruby/symbol foo",
      "!ruby/sym:foo foo",
      "!ruby/range 1..2",
      "!ruby/string:Foo 5"
    ]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(tagged)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "invalid YAML: Tried to load unspecified class", `${tagged} was accepted`);
    }
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("!ruby/module Kernel")));
    output = lintFixture(fixture, "fail");
    expectContains(output, "Tried to load unspecified class: Kernel", "!ruby/module was not rejected");
    for (const tagged of ["!ruby/string 5", "!ruby/object:Foo x", "!ruby/encoding UTF-8", "!ruby/class Date"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(tagged)));
      lintFixture(fixture, "ok");
    }
    for (const tagged of ["!ruby/class:String 5", "!ruby/module:Foo 5", "!ruby/xyz 5"]) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry(tagged)));
      output = lintFixture(fixture, "fail");
      expectContains(output, "intents[0]: intent is required", `${tagged} resolved to a string`);
    }
    const malformedMerge = (items) => `version: 1
intents:
  - <<: ${items}
    intent: qa
`;
    for (const items of ["[42, {owner: qa}]", "[{intent: first}, 42]", '[[{owner: qa}], {positive: ["qa"]}]']) {
      fs2.writeFileSync(path2.join(fixture, "registry.yaml"), malformedMerge(items));
      output = lintFixture(fixture, "fail");
      expectContains(output, "intents[0]: owner is required", `merge ${items} merged non-map items`);
    }
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), malformedMerge("[*base]"));
    output = lintFixture(fixture, "fail");
    expectContains(output, "invalid YAML: Unknown alias: base", "merge-seq alias was not rejected");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:15"\n    owner_skill: bar-baz\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\nexternal_tools:\n  15:\n    owner_skill: bar-baz\n"
    );
    output = lintFixture(fixture, "fail");
    expectContains(
      output,
      "external owner 15 must record shipped owner_skill bar-baz",
      "integer external_tools key matched a string owner lookup"
    );
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    owner_skill: bar-baz\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\nexternal_tools:\n  foo:\n    owner_skill: bar-baz\n"
    );
    output = lintFixture(fixture, "fail");
    expectNotContains(output, "must record shipped owner_skill", "string external_tools key stopped matching");
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      'version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n  15:\n    upstreams: []\n  "15":\n    imported_ideas: []\n'
    );
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("qa")));
    output = lintFixture(fixture, "fail");
    assert.equal(
      (output.match(/provenance has no skill directory for 15/g) ?? []).length,
      2,
      "duplicate typed keys collapsed in provenance diagnostics"
    );
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("1234567890123456.0")}${entry("1234567890123456.00")}`));
    output = lintFixture(fixture, "fail");
    expectContains(
      output,
      "duplicate intent owner for 1.234567890123456e+15",
      "float in [1e15, 1e16) rendered decimal instead of exponential"
    );
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("999999999999999.0")));
    output = lintFixture(fixture, "fail");
    expectNotContains(output, "e+", "float below 1e15 rendered exponentially");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      `\uFEFFversion: 1
intents:
  - intent: qa
    owner: qa
    positive:
      - "qa"
    near_miss:
      - "near"
    project_overrides: []
`
    );
    output = lintFixture(fixture, "fail");
    expectContains(output, "registry.yaml: intents must be a list", "BOM-prefixed registry parsed as a valid document");
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      `\uFEFFversion: 1
skills:
  qa:
    upstreams: []
    imported_ideas: []
    local_changes: []
    last_reviewed: 2026-10-31
`
    );
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("qa")));
    output = lintFixture(fixture, "fail");
    expectContains(output, "sources.yaml: skills must be a mapping", "BOM-prefixed sources parsed as a valid document");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      `\uFEFF
version: 1
intents:
  - intent: qa
    owner: qa
    positive:
      - "qa"
    near_miss:
      - "near"
    project_overrides: []
`
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n"
    );
    lintFixture(fixture, "ok");
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(`${entry("2020-01-01")}${entry("2020-1-1")}`));
    output = lintFixture(fixture, "fail");
    expectContains(
      output,
      "duplicate intent owner for 2020-01-01",
      "calendar-equal date spellings did not intern to one intent"
    );
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    guide: 2020-1-1\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    output = lintFixture(fixture, "fail");
    expectContains(output, "unknown local guide 2020-01-01", "date guide rendered the non-normalized spelling");
    fs2.writeFileSync(
      path2.join(fixture, "registry.yaml"),
      registryFor('  - intent: qa\n    owner: "external:foo"\n    owner_skill: 2020-01-01\n    guide: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n')
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\nexternal_tools:\n  foo:\n    owner_skill: 2020-1-1\n"
    );
    output = lintFixture(fixture, "fail");
    expectNotContains(
      output,
      "must record shipped owner_skill",
      "calendar-equal owner_skill dates compared unequal"
    );
    fs2.writeFileSync(
      path2.join(fixture, "sources.yaml"),
      "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n  zz:\n    upstreams: []\n  zz:\n    imported_ideas: []\n"
    );
    fs2.writeFileSync(path2.join(fixture, "registry.yaml"), registryFor(entry("qa")));
    output = lintFixture(fixture, "fail");
    assert.equal(
      (output.match(/provenance has no skill directory for zz/g) ?? []).length,
      1,
      "identical duplicate string keys reported twice in provenance diagnostics"
    );
  });
  await t.test("mechanism verification", () => {
    const mechanismHome = path2.join(scratch, "mechanisms");
    fs2.mkdirSync(mechanismHome, { recursive: true });
    linkShippedSkills(mechanismHome);
    const fullPath = mechanismPath("mechanism-bin");
    const before = snapshot(scratch);
    let result = run(VERIFY, [], { home: mechanismHome, path: fullPath, readOnly: true, exitCode: 0 });
    assert.deepEqual(snapshot(scratch), before, "verification changed the filesystem");
    expectContains(result.output, "5 CLIs", "verification omitted CLI summary");
    expectContains(result.output, "5 skill shims", "verification omitted shim summary");
    expectContains(result.output, "Node.js >= 20", "verification omitted Node floor");
    const allMissing = path2.join(scratch, "without-mechanisms");
    fs2.mkdirSync(allMissing, { recursive: true });
    fs2.symlinkSync(installedCommand("bash"), path2.join(allMissing, "bash"));
    result = run(VERIFY, [], { home: mechanismHome, path: `${allMissing}:/usr/bin:/bin`, readOnly: true, success: false });
    for (const [cli] of MECHANISMS) expectContains(result.output, `missing CLI: ${cli}`, `all-missing path omitted ${cli}`);
    const oneMissing = mechanismPath("without-gh-axi", "gh-axi");
    result = run(VERIFY, [], { home: mechanismHome, path: oneMissing, readOnly: true, success: false });
    expectContains(result.output, "missing CLI: gh-axi", "single missing CLI was not reported");
    assert.equal((result.output.match(/missing CLI:/g) ?? []).length, 1);
    const allShims = path2.join(scratch, "without-all-shims");
    linkShippedSkills(allShims);
    for (const [, shim] of MECHANISMS) fs2.rmSync(path2.join(allShims, ".agents/skills", shim, "SKILL.md"));
    const shimBefore = snapshot(allShims);
    const fast = fastPath();
    result = run(VERIFY, [], { home: allShims, path: fast, readOnly: true, success: false });
    for (const [cli, shim] of MECHANISMS) {
      expectContains(result.output, `missing skill shim: ${allShims}/.agents/skills/${shim}/SKILL.md (CLI ${cli})`, `all-shims omitted ${shim}`);
    }
    assert.deepEqual(snapshot(allShims), shimBefore, "all-shims check repaired HOME");
    const oneShim = path2.join(scratch, "without-shim-lavish");
    linkShippedSkills(oneShim);
    fs2.rmSync(path2.join(oneShim, ".agents/skills/lavish/SKILL.md"));
    result = run(VERIFY, [], { home: oneShim, path: fast, readOnly: true, success: false });
    expectContains(result.output, `missing skill shim: ${oneShim}/.agents/skills/lavish/SKILL.md (CLI lavish-axi)`, "single missing shim was not reported");
    assert.equal((result.output.match(/missing skill shim:/g) ?? []).length, 1);
    const failedBin = path2.join(scratch, "failed-help");
    fs2.mkdirSync(failedBin);
    fs2.writeFileSync(path2.join(failedBin, "gh-axi"), "#!/bin/sh\nexit 23\n");
    fs2.chmodSync(path2.join(failedBin, "gh-axi"), 493);
    result = run(VERIFY, [], { home: mechanismHome, path: `${failedBin}:${fast}`, readOnly: true, success: false });
    expectContains(result.output, "CLI --help failed: gh-axi", "failing help was accepted");
    expectContains(result.output, DOTFILES, "failing help did not name the installer");
    const fastWithoutGh = path2.join(scratch, "fast-without-gh");
    fs2.mkdirSync(fastWithoutGh);
    for (const [cli] of MECHANISMS) {
      if (cli === "gh-axi") continue;
      fs2.writeFileSync(path2.join(fastWithoutGh, cli), "#!/bin/sh\nexit 0\n");
      fs2.chmodSync(path2.join(fastWithoutGh, cli), 493);
    }
    fs2.symlinkSync(installedCommand("node"), path2.join(fastWithoutGh, "node"));
    const fastWithoutGhPath = `${fastWithoutGh}:/usr/bin:/bin`;
    run(INSTALL, [], { home: mechanismHome, path: fast });
    const installed = snapshot(mechanismHome);
    run(INSTALL, ["--check"], { home: mechanismHome, path: fast, readOnly: true, exitCode: 0 });
    result = run(INSTALL, ["--check"], { home: mechanismHome, path: fastWithoutGhPath, readOnly: true, success: false });
    expectContains(result.output, "missing CLI: gh-axi", "install --check omitted mechanism failure");
    assert.deepEqual(snapshot(mechanismHome), installed, "install --check changed HOME");
    const emptyHome = path2.join(scratch, "missing-mechanisms-home");
    fs2.mkdirSync(emptyHome);
    result = run(VERIFY, [], { home: emptyHome, path: "/usr/bin:/bin", readOnly: true, success: false });
    for (const [cli, shim] of MECHANISMS) {
      expectContains(result.output, `missing CLI: ${cli}`, `empty home omitted ${cli}`);
      expectContains(result.output, `/.agents/skills/${shim}/SKILL.md (CLI ${cli})`, `empty home omitted shim ${shim}`);
    }
    run(VERIFY, ["--help"], { home: emptyHome, path: "/usr/bin:/bin", readOnly: true });
    run(VERIFY, ["--unknown"], { home: emptyHome, path: "/usr/bin:/bin", readOnly: true, exitCode: 2 });
    run("/bin/bash", [VERIFY], { home: mechanismHome, path: fast, readOnly: true });
    run("/bin/bash", [INSTALL, "--check"], { home: mechanismHome, path: fast, readOnly: true });
    const oldNode = path2.join(scratch, "old-node");
    fs2.mkdirSync(oldNode);
    fs2.writeFileSync(path2.join(oldNode, "node"), "#!/bin/sh\nprintf '18.20.0\\n'\n");
    fs2.chmodSync(path2.join(oldNode, "node"), 493);
    result = run(VERIFY, [], {
      home: mechanismHome,
      path: `${oldNode}:${fast}`,
      readOnly: true,
      success: false
    });
    expectContains(result.output, "Node.js 20 or newer required", "old Node floor was not rejected");
  });
  await t.test("shared installer matrix", () => {
    const matrixHome = path2.join(scratch, "matrix");
    linkShippedSkills(matrixHome);
    for (const agent of AGENTS) {
      const root = path2.join(matrixHome, ROOT_PATHS[agent]);
      fs2.mkdirSync(path2.join(root, "unrelated-skill"), { recursive: true });
      fs2.writeFileSync(path2.join(root, "unrelated-skill/marker"), "keep skill\n");
      fs2.writeFileSync(path2.join(path2.dirname(root), "settings.json"), "keep config\n");
    }
    const before = snapshot(matrixHome);
    run(INSTALL, [], { home: matrixHome, path: fastPath() });
    for (const agent of AGENTS) {
      const root = path2.join(matrixHome, ROOT_PATHS[agent]);
      for (const skill of SKILLS) {
        assert.ok(fs2.lstatSync(path2.join(root, skill)).isSymbolicLink(), `${agent}/${skill} not installed`);
      }
      assert.equal(fs2.readFileSync(path2.join(root, "unrelated-skill/marker"), "utf8"), "keep skill\n");
      assert.equal(fs2.readFileSync(path2.join(path2.dirname(root), "settings.json"), "utf8"), "keep config\n");
    }
    const installed = snapshot(matrixHome);
    const beforePaths = new Set(before.map((line) => line.split("|")[0]));
    for (const line of installed) {
      const relative = line.split("|")[0];
      if (beforePaths.has(relative)) continue;
      const type = line.split("|")[1];
      let allowed = false;
      if (type === "dir") {
        for (const agent of AGENTS) {
          const root = ROOT_PATHS[agent];
          if (root === relative || root.startsWith(`${relative}/`)) allowed = true;
        }
      } else if (type === "link") {
        for (const agent of AGENTS) {
          for (const skill of SKILLS) if (relative === `${ROOT_PATHS[agent]}/${skill}`) allowed = true;
        }
      }
      assert.ok(allowed, `installer wrote unexpected path: ${line}`);
    }
    run(INSTALL, ["--check", "--agent", "all"], { home: matrixHome, path: fastPath() });
    const checked = snapshot(matrixHome);
    run(INSTALL, ["--agent", "pi", "--agent", "pi,pi"], { home: matrixHome, path: fastPath() });
    assert.deepEqual(snapshot(matrixHome), checked, "reinstall changed filesystem metadata or contents");
    for (const agent of AGENTS) fs2.rmSync(path2.join(matrixHome, ROOT_PATHS[agent], SKILLS[0]));
    let result = run(INSTALL, ["--check"], { home: matrixHome, path: fastPath(), success: false });
    for (const agent of AGENTS) expectContains(result.output, `${agent}/${SKILLS[0]}: missing or foreign install`, `check omitted ${agent} drift`);
    run(INSTALL, [], { home: matrixHome, path: fastPath() });
    const collisionHome = path2.join(scratch, "collisions");
    linkShippedSkills(collisionHome);
    const outside = path2.join(scratch, "unrelated-config");
    fs2.mkdirSync(outside);
    fs2.writeFileSync(path2.join(outside, "marker"), "keep\n");
    const collisions = [
      path2.join(collisionHome, ROOT_PATHS.pi, SKILLS[0]),
      path2.join(collisionHome, ROOT_PATHS.opencode, SKILLS[0]),
      path2.join(collisionHome, ROOT_PATHS.codex, SKILLS[0]),
      path2.join(collisionHome, ROOT_PATHS["claude-code"], SKILLS[0])
    ];
    for (const collision of collisions) fs2.mkdirSync(path2.dirname(collision), { recursive: true });
    fs2.writeFileSync(collisions[0], "foreign file\n");
    fs2.mkdirSync(collisions[1]);
    fs2.symlinkSync(fs2.realpathSync(outside), collisions[2]);
    fs2.symlinkSync(path2.join(scratch, "absent-collision"), collisions[3]);
    const collisionBefore = snapshot(collisionHome);
    run(INSTALL, [], { home: collisionHome, path: fastPath(), success: false });
    for (const agent of AGENTS) assert.ok(!fs2.existsSync(path2.join(collisionHome, ROOT_PATHS[agent], SKILLS[1])));
    assert.deepEqual(snapshot(collisionHome), collisionBefore, "collision install changed foreign paths");
    result = run(INSTALL, ["--check"], { home: collisionHome, path: fastPath(), success: false });
    for (const agent of AGENTS) expectContains(result.output, `${agent}/${SKILLS[0]}: missing or foreign install`, `check omitted collision for ${agent}`);
    result = run(INSTALL, ["--uninstall"], { home: collisionHome, path: fastPath() });
    for (const collision of collisions) expectContains(result.output, `leaving unrelated path ${collision}`, `uninstall did not report ${collision}`);
    assert.deepEqual(snapshot(collisionHome), collisionBefore, "uninstall changed a collision type");
    const blockedHome = path2.join(scratch, "blocked");
    fs2.mkdirSync(path2.dirname(path2.join(blockedHome, ROOT_PATHS["claude-code"], SKILLS[0])), { recursive: true });
    fs2.writeFileSync(path2.join(blockedHome, ROOT_PATHS["claude-code"], SKILLS[0]), "foreign file\n");
    const blockedBefore = snapshot(blockedHome);
    run(INSTALL, [], { home: blockedHome, path: fastPath(), success: false });
    assert.deepEqual(snapshot(blockedHome), blockedBefore, "late-agent collision caused a partial all-agent install");
    const redirectedHome = path2.join(scratch, "redirected");
    fs2.mkdirSync(redirectedHome);
    fs2.symlinkSync(outside, path2.join(redirectedHome, ".claude"));
    const redirectedBefore = snapshot(scratch);
    run(INSTALL, [], { home: redirectedHome, path: fastPath(), success: false });
    run(INSTALL, ["--uninstall"], { home: redirectedHome, path: fastPath(), success: false });
    assert.deepEqual(snapshot(scratch), redirectedBefore, "installer followed a config symlink");
  });
  await t.test("inventory listing", () => {
    const inventoryHome = path2.join(scratch, "inventory");
    linkShippedSkills(inventoryHome);
    const fast = fastPath();
    const rows = SKILLS.length * AGENTS.length;
    let result = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(
      result.output,
      `Summary: 0 shipped, 0 installed, 0 missing, 0 stale; 5 external entries.`,
      "fresh listing summary is wrong"
    );
    run(INSTALL, ["list", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    run(INSTALL, [], { home: inventoryHome, path: fast });
    const installedState = snapshot(inventoryHome);
    result = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(snapshot(inventoryHome), installedState, "list changed HOME");
    for (const skill of SKILLS) expectContains(result.output, skill, `listing omitted ${skill}`);
    expectContains(
      result.output,
      `Summary: 0 shipped, ${rows} installed, 0 missing, 0 stale; 5 external entries.`,
      "clean listing summary is wrong"
    );
    expectContains(result.output, `em-skills: agents: ${AGENTS.join(", ")}`, "listing omitted the agent selection");
    const positional = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const aliasFlag = run(INSTALL, ["--list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    assert.equal(aliasFlag.output, positional.output, "--list differs from list");
    run(INSTALL, ["list", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const jsonResult = run(INSTALL, ["list", "--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const document = JSON.parse(jsonResult.output);
    const catalogue = catalogueRows(positional.output);
    assert.deepEqual(catalogue.map((row) => row.name), SKILLS, "expected one sorted row per skill");
    for (const row of catalogue) {
      assert.equal(row.agents, AGENTS.join(", "));
      assert.equal(row.group, "installed");
      assert.equal(row.lines.join(" "), document.skills.find((entry) => entry.name === row.name)?.description);
    }
    assert.ok(catalogue[0].lines.length > 1, "long description did not wrap");
    const audit = run(INSTALL, ["list", "--per-agent", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const auditTable = audit.output.split("\nExternal tools")[0].trimEnd().split("\n");
    const auditHeader = auditTable.findIndex((line) => /^SKILL\s+DESCRIPTION\s+AGENT\s+TARGET\s+STATUS\s*$/.test(line));
    assert.ok(auditHeader >= 0, "missing per-agent table header");
    const auditRows = auditTable.slice(auditHeader + 1).map((line) => {
      const [name, , agent, target, status] = line.trimEnd().split(/ {2,}/);
      return { name, agent, target, status };
    });
    assert.deepEqual(auditRows, document.skills.map(({ name, agents, target, status }) => ({
      name,
      agent: agents[0],
      target,
      status
    })));
    assert.equal(
      audit.output.slice(audit.output.indexOf("\nExternal tools")),
      positional.output.slice(positional.output.indexOf("\nExternal tools"))
    );
    const auditJson = run(INSTALL, ["list", "--per-agent", "--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    assert.equal(auditJson.output, jsonResult.output);
    assert.equal(document.source_root, fs2.realpathSync(path2.join(ROOT, "skills")));
    assert.deepEqual(document.agents, [...AGENTS]);
    assert.equal(document.skills.length, rows);
    assert.equal(document.skills[0]?.name, SKILLS[0]);
    assert.equal(document.skills[0]?.agents[0], "pi");
    for (const agent of AGENTS) {
      for (const skill of SKILLS) {
        const row = document.skills.find((entry) => entry.name === skill && entry.agents[0] === agent);
        assert.ok(row, `missing inventory row for ${agent}/${skill}`);
        assert.equal(row.status, "installed", `${agent}/${skill} is not installed`);
        assert.ok(row.description !== null && row.description.length > 0, `${agent}/${skill} lost its description`);
        assert.equal(row.target, path2.join(inventoryHome, ROOT_PATHS[agent], skill));
      }
    }
    assert.deepEqual(document.summary, { shipped: 0, installed: rows, missing: 0, stale: 0 });
    assert.equal(document.external_tools.length, MECHANISMS.length);
    for (const [, shim] of MECHANISMS) {
      const tool = document.external_tools.find((entry) => entry.name === shim);
      assert.ok(tool, `external tools omitted ${shim}`);
      assert.equal(tool.source, "directory");
      assert.ok(tool.resolved.startsWith(`${inventoryHome}${path2.sep}`));
    }
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.pi, SKILLS[0]));
    result = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(result.output, "missing", "removed link did not report missing");
    const drift = catalogueRows(result.output);
    assert.deepEqual(drift.map((row) => row.name), [...SKILLS.slice(1), SKILLS[0]]);
    assert.equal(drift[drift.length - 1].agents, "pi (missing), opencode, codex, claude-code");
    assert.equal(drift[drift.length - 1].group, "missing");
    expectContains(
      result.output,
      `Summary: 0 shipped, ${rows - 1} installed, 1 missing, 0 stale; 5 external entries.`,
      "missing listing summary is wrong"
    );
    run(INSTALL, ["list", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 1 });
    run(INSTALL, [], { home: inventoryHome, path: fast });
    assert.ok(fs2.lstatSync(path2.join(inventoryHome, ROOT_PATHS.pi, SKILLS[0])).isSymbolicLink(), "reinstall did not restore the link");
    const foreign = path2.join(scratch, "foreign-skill");
    fs2.mkdirSync(foreign, { recursive: true });
    fs2.writeFileSync(
      path2.join(foreign, "SKILL.md"),
      "---\nname: foreign\ndescription: Use when simulating a foreign checkout with a deliberately long description that exceeds the fixed table width.\n---\n\nForeign body.\n"
    );
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.codex, SKILLS[1]));
    fs2.symlinkSync(foreign, path2.join(inventoryHome, ROOT_PATHS.codex, SKILLS[1]));
    fs2.symlinkSync(foreign, path2.join(inventoryHome, ROOT_PATHS.pi, "retired-test-skill"));
    fs2.symlinkSync(path2.join(scratch, "absent-skill"), path2.join(inventoryHome, ROOT_PATHS.pi, "dangling-test-skill"));
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.opencode, SKILLS[2]));
    fs2.mkdirSync(path2.join(inventoryHome, ROOT_PATHS.opencode, SKILLS[2]));
    result = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(result.output, "stale", "planted stale entries were not reported");
    expectContains(
      result.output,
      `Summary: 0 shipped, ${rows - 2} installed, 0 missing, 4 stale; 5 external entries.`,
      "stale listing summary is wrong"
    );
    expectContains(result.output, "(unavailable)", "dangling link description was invented");
    const staleRows = catalogueRows(result.output).filter((row) => row.group === "stale");
    assert.deepEqual(staleRows.map((row) => row.name), [SKILLS[1], SKILLS[2], "dangling-test-skill", "retired-test-skill"].sort());
    assert.equal(staleRows.find((row) => row.name === SKILLS[1])?.agents, "pi, opencode, codex (stale), claude-code");
    result = run(INSTALL, ["list", "--per-agent", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 1 });
    expectContains(
      result.output,
      "Use when simulating a foreign checkout with a deliberately long...",
      "long served description was not capped"
    );
    expectNotContains(
      result.output,
      "description that exceeds the fixed table width",
      "truncated description leaked past the cap"
    );
    assertTableAligned(result.output, "stale listing");
    run(INSTALL, ["list", "--strict"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 1 });
    const staleJson = run(INSTALL, ["list", "--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const staleDocument = JSON.parse(staleJson.output);
    assert.equal(staleDocument.summary.stale, 4);
    const foreignRow = staleDocument.skills.find((entry) => entry.name === SKILLS[1] && entry.agents[0] === "codex");
    assert.equal(foreignRow?.status, "stale", "foreign link under a release name is not stale");
    assert.equal(
      foreignRow?.description,
      "Use when simulating a foreign checkout with a deliberately long description that exceeds the fixed table width.",
      "the full description did not stay in the JSON document"
    );
    const retiredRow = staleDocument.skills.find((entry) => entry.name === "retired-test-skill");
    assert.equal(retiredRow?.status, "stale", "extra foreign link is not stale");
    const danglingRow = staleDocument.skills.find((entry) => entry.name === "dangling-test-skill");
    assert.equal(danglingRow?.status, "stale", "dangling link is not stale");
    assert.equal(danglingRow?.description, null, "dangling description is not a gap");
    const occupiedRow = staleDocument.skills.find((entry) => entry.name === SKILLS[2] && entry.agents[0] === "opencode");
    assert.equal(occupiedRow?.status, "stale", "foreign directory occupying a target is not stale");
    assert.equal(occupiedRow?.description, null, "occupied target invented a description");
    const blockSkill = path2.join(scratch, "block-skill");
    fs2.mkdirSync(blockSkill, { recursive: true });
    fs2.writeFileSync(
      path2.join(blockSkill, "SKILL.md"),
      "---\nname: block-skill\ndescription: |\n  Use when reporting a literal block scalar\n  that spans two lines.\n---\n\nBody.\n"
    );
    const foldedSkill = path2.join(scratch, "folded-skill");
    fs2.mkdirSync(foldedSkill, { recursive: true });
    fs2.writeFileSync(
      path2.join(foldedSkill, "SKILL.md"),
      "---\nname: folded-skill\ndescription: >-\n  Use when reporting a folded block scalar\n  that spans two lines.\n---\n\nBody.\n"
    );
    const decoySkill = path2.join(scratch, "decoy-skill");
    fs2.mkdirSync(decoySkill, { recursive: true });
    fs2.writeFileSync(
      path2.join(decoySkill, "SKILL.md"),
      "---\nname: decoy-skill\n---\n\nBody.\n\ndescription: Not the frontmatter description.\n"
    );
    fs2.symlinkSync(blockSkill, path2.join(inventoryHome, ROOT_PATHS.pi, "block-test-skill"));
    fs2.symlinkSync(foldedSkill, path2.join(inventoryHome, ROOT_PATHS.pi, "folded-test-skill"));
    fs2.symlinkSync(decoySkill, path2.join(inventoryHome, ROOT_PATHS.pi, "decoy-test-skill"));
    const scalarJson = run(INSTALL, ["list", "--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const scalarDocument = JSON.parse(scalarJson.output);
    for (const [name, expected] of [
      ["block-test-skill", "Use when reporting a literal block scalar that spans two lines."],
      ["folded-test-skill", "Use when reporting a folded block scalar that spans two lines."]
    ]) {
      assert.equal(
        scalarDocument.skills.find((entry) => entry.name === name)?.description,
        expected,
        `${name} frontmatter was reported as its indicator`
      );
    }
    assert.equal(
      scalarDocument.skills.find((entry) => entry.name === "decoy-test-skill")?.description,
      null,
      "a body line was read as the frontmatter description"
    );
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.pi, "block-test-skill"));
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.pi, "folded-test-skill"));
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.pi, "decoy-test-skill"));
    const unicodePrefix = `Use when ${"x".repeat(53)}`;
    const unicodeDescription = `${unicodePrefix}\xE9\xE9!`;
    const unicodeSkill = path2.join(scratch, "unicode-skill");
    fs2.mkdirSync(unicodeSkill, { recursive: true });
    fs2.writeFileSync(
      path2.join(unicodeSkill, "SKILL.md"),
      `---
name: unicode-skill
description: ${unicodeDescription}
---

Body.
`
    );
    fs2.symlinkSync(unicodeSkill, path2.join(inventoryHome, ROOT_PATHS.pi, "unicode-test-skill"));
    const unicodeBytes = run(INSTALL, ["list", "--per-agent"], {
      home: inventoryHome,
      path: fast,
      readOnly: true,
      exitCode: 0,
      locale: "C"
    });
    expectContains(unicodeBytes.output, `${unicodePrefix}...`, "byte cut kept an incomplete character");
    expectNotContains(unicodeBytes.output, "\uFFFD", "byte cut emitted invalid UTF-8");
    assertTableAligned(unicodeBytes.output, "byte locale");
    const utf8 = utf8Locale();
    if (utf8) {
      const unicodeText = run(INSTALL, ["list", "--per-agent"], {
        home: inventoryHome,
        path: fast,
        readOnly: true,
        exitCode: 0,
        locale: utf8
      });
      expectContains(unicodeText.output, unicodeDescription, "character locale lost the full description");
      assertTableAligned(unicodeText.output, "UTF-8 locale");
    }
    const unicodeCatalogue = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0, locale: "C" });
    const unicode = catalogueRows(unicodeCatalogue.output).find((row) => row.name === "unicode-test-skill");
    assert.equal(unicode?.lines.join(" "), unicodeDescription, "catalogue split or clipped an oversized word");
    fs2.rmSync(path2.join(inventoryHome, ROOT_PATHS.pi, "unicode-test-skill"));
    fs2.mkdirSync(path2.join(inventoryHome, ROOT_PATHS["claude-code"], "personal-claude-skill"));
    fs2.writeFileSync(
      path2.join(inventoryHome, ROOT_PATHS["claude-code"], "personal-claude-skill", "SKILL.md"),
      "---\nname: personal-claude-skill\ndescription: Use when keeping out.\n---\n\nBody.\n"
    );
    result = run(INSTALL, ["list"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(result.output, "personal-claude-skill", "external section omitted an unowned directory");
    expectContains(
      result.output,
      `Summary: 0 shipped, ${rows - 2} installed, 0 missing, 4 stale; 6 external entries.`,
      "external listing summary is wrong"
    );
    result = run(INSTALL, ["list", "--agent", "claude-code"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(result.output, "em-skills: agents: claude-code", "narrow listing omitted the agent header");
    expectContains(
      result.output,
      `Summary: 0 shipped, ${SKILLS.length} installed, 0 missing, 0 stale; 1 external entries.`,
      "claude-only listing summary is wrong"
    );
    expectContains(result.output, "directory", "external source label missing");
    const wrapper = path2.join(inventoryHome, ROOT_PATHS.pi, "skills-inventory", "scripts", "inventory.sh");
    const directJson = run(INSTALL, ["list", "--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    const wrapperJson = run(wrapper, ["--json"], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    assert.equal(wrapperJson.output, directJson.output, "wrapper output differs from the listing verb");
    const wrapperText = run(wrapper, [], { home: inventoryHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(wrapperText.output, "em-skills: inventory from", "wrapper did not run the listing verb");
    for (const args of [
      ["--bogus"],
      ["--json"],
      ["--per-agent"],
      ["--strict"],
      ["list", "--bogus"],
      ["list", "extra"],
      ["--list", "--check"],
      ["--check", "--list"],
      ["--json", "--check"]
    ]) {
      const before = snapshot(inventoryHome);
      const bad = run(INSTALL, args, { home: inventoryHome, path: fast, exitCode: 2 });
      expectContains(bad.output, "Usage:", `bad arguments did not print usage: ${args.join(" ")}`);
      assert.deepEqual(snapshot(inventoryHome), before, `invalid listing arguments wrote files: ${args.join(" ")}`);
    }
    const help = run(INSTALL, ["--help"], { home: inventoryHome, path: fast, exitCode: 0 });
    expectContains(help.output, "--list", "usage omits the listing verb");
    expectContains(help.output, "--per-agent", "usage omits the per-agent table");
    expectContains(help.output, "stale", "usage omits the stale status");
    const sharedRootRun = run(INSTALL, ["list", "--json", "--agent", "pi"], {
      home: inventoryHome,
      path: fast,
      readOnly: true,
      exitCode: 0,
      overrides: { PI_CODING_AGENT_DIR: path2.join(inventoryHome, ".agents") }
    });
    const sharedRootDocument = JSON.parse(sharedRootRun.output);
    assert.deepEqual(
      sharedRootDocument.external_tools.map((entry) => entry.name).sort(),
      MECHANISMS.map(([, shim]) => shim).sort(),
      "shared root scan duplicated entries already scanned as a selected root"
    );
    const sharedConfig = path2.join(inventoryHome, ".config/opencode/skills");
    fs2.mkdirSync(path2.join(sharedConfig, "personal-shared-root"), { recursive: true });
    const sharedConfigRun = run(INSTALL, ["list", "--json", "--agent", "pi,opencode"], {
      home: inventoryHome,
      path: fast,
      readOnly: true,
      exitCode: 0,
      overrides: { PI_CODING_AGENT_DIR: path2.join(inventoryHome, ".config/opencode") }
    });
    const sharedConfigDocument = JSON.parse(sharedConfigRun.output);
    assert.equal(
      sharedConfigDocument.external_tools.filter((entry) => entry.name === "personal-shared-root").length,
      1,
      "two selections resolving to one root duplicated its external entries"
    );
    assert.equal(
      new Set(sharedConfigDocument.external_tools.map((entry) => entry.path)).size,
      sharedConfigDocument.external_tools.length,
      "the listing reported one external path more than once"
    );
    fs2.rmSync(sharedConfig, { recursive: true, force: true });
  });
  await t.test("inventory root selection", () => {
    const fast = fastPath();
    const standaloneHome = path2.join(scratch, "standalone-layout");
    linkShippedSkills(standaloneHome);
    run(INSTALL, [], { home: standaloneHome, path: fast });
    let result = run(INSTALL, ["list"], { home: standaloneHome, path: fast, readOnly: true, exitCode: 0 });
    expectContains(
      result.output,
      `Summary: 0 shipped, ${SKILLS.length * AGENTS.length} installed, 0 missing, 0 stale; ${MECHANISMS.length} external entries.`,
      "standalone layout summary is wrong"
    );
    const standalone = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: standaloneHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(standalone.skills.length, SKILLS.length * AGENTS.length, "standalone layout row count is wrong");
    for (const row of standalone.skills) {
      assert.equal(row.status, "installed", `standalone ${row.agents[0]}/${row.name} is not installed`);
      assert.equal(row.target, path2.join(standaloneHome, ROOT_PATHS[row.agents[0]], row.name));
    }
    assert.deepEqual(standalone.summary, {
      shipped: 0,
      installed: SKILLS.length * AGENTS.length,
      missing: 0,
      stale: 0
    });
    assert.deepEqual(
      standalone.external_tools.map((entry) => entry.name).sort(),
      MECHANISMS.map(([, shim]) => shim).sort(),
      "standalone layout external section is wrong"
    );
    run(INSTALL, ["list", "--strict"], { home: standaloneHome, path: fast, readOnly: true, exitCode: 0 });
    const sharedHome = path2.join(scratch, "shared-layout");
    linkShippedSkills(sharedHome);
    linkReleaseSkills(sharedHome, ".agents/skills");
    linkReleaseSkills(sharedHome, ".claude/skills");
    result = run(INSTALL, ["list"], { home: sharedHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(catalogueRows(result.output).map((row) => row.agents), SKILLS.map(() => AGENTS.join(", ")));
    expectContains(
      result.output,
      `Summary: 0 shipped, ${SKILLS.length * AGENTS.length} installed, 0 missing, 0 stale; ${MECHANISMS.length} external entries.`,
      "shared layout summary is wrong"
    );
    const shared = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: sharedHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(shared.skills.length, SKILLS.length * AGENTS.length, "shared layout row count is wrong");
    for (const row of shared.skills) {
      assert.equal(row.status, "installed", `shared ${row.agents[0]}/${row.name} is not installed`);
      const served = row.agents[0] === "claude-code" ? ".claude/skills" : ".agents/skills";
      assert.equal(row.target, path2.join(sharedHome, served, row.name));
    }
    assert.deepEqual(shared.summary, {
      shipped: 0,
      installed: SKILLS.length * AGENTS.length,
      missing: 0,
      stale: 0
    });
    for (const tool of shared.external_tools) {
      assert.ok(!SKILLS.includes(tool.name), `release link ${tool.name} appeared in the external-tools section`);
    }
    assert.deepEqual(
      shared.external_tools.map((entry) => entry.name).sort(),
      MECHANISMS.map(([, shim]) => shim).sort(),
      "shared layout external section is wrong"
    );
    run(INSTALL, ["list", "--strict"], { home: sharedHome, path: fast, readOnly: true, exitCode: 0 });
    for (const root of [".agents/skills", ".claude/skills"]) {
      fs2.symlinkSync(path2.join(ROOT, "skills/retired"), path2.join(sharedHome, root, "retired"));
    }
    result = run(INSTALL, ["list", "--strict"], { home: sharedHome, path: fast, readOnly: true, exitCode: 1 });
    const retired = catalogueRows(result.output).filter((row) => row.name === "retired");
    assert.deepEqual(retired, [{ name: "retired", agents: AGENTS.join(", "), lines: ["(unavailable)"], group: "stale" }]);
    const claudeHome = path2.join(scratch, "claude-only-layout");
    linkReleaseSkills(claudeHome, ".claude/skills");
    result = run(INSTALL, ["list"], { home: claudeHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(catalogueRows(result.output).map((row) => row.agents), SKILLS.map(() => "claude-code"));
    expectContains(
      result.output,
      `Summary: 0 shipped, ${SKILLS.length} installed, 0 missing, 0 stale; 0 external entries.`,
      "claude-only layout summary is wrong"
    );
    const claudeOnly = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: claudeHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(claudeOnly.skills.length, SKILLS.length, "claude-only layout row count is wrong");
    for (const row of claudeOnly.skills) {
      assert.deepEqual(row.agents, ["claude-code"], `claude-only ${row.name} is labelled with another agent`);
      assert.equal(row.target, path2.join(claudeHome, ".claude/skills", row.name));
      assert.equal(row.status, "installed", `claude-only ${row.name} is not installed`);
    }
    assert.deepEqual(claudeOnly.summary, { shipped: 0, installed: SKILLS.length, missing: 0, stale: 0 });
    run(INSTALL, ["list", "--strict"], { home: claudeHome, path: fast, readOnly: true, exitCode: 0 });
    const codexHome = path2.join(scratch, "codex-only-layout");
    linkReleaseSkills(codexHome, ROOT_PATHS.codex);
    const readCodexFixture = (flags, exitCode = 0) => run(INSTALL, ["list", ...flags], { home: codexHome, path: fast, readOnly: true, exitCode }).output;
    const codexRows = catalogueRows(readCodexFixture([]));
    assert.deepEqual(codexRows.map((row) => [row.name, row.agents]), SKILLS.map((name) => [name, "codex"]));
    linkReleaseSkills(codexHome, ROOT_PATHS.pi, [SKILLS[0]]);
    fs2.mkdirSync(path2.join(codexHome, ROOT_PATHS.opencode), { recursive: true });
    linkReleaseSkills(codexHome, ROOT_PATHS["claude-code"], [SKILLS[0]]);
    fs2.writeFileSync(path2.join(codexHome, ROOT_PATHS["claude-code"], SKILLS[1]), "foreign");
    const multiStatus = catalogueRows(readCodexFixture(["--strict"], 1));
    assert.deepEqual(multiStatus.map((row) => row.name), [SKILLS[0], ...SKILLS.slice(2), SKILLS[1]]);
    assert.deepEqual(multiStatus.map((row) => row.group), ["shipped", ...SKILLS.slice(2).map(() => "missing"), "stale"]);
    assert.equal(multiStatus[multiStatus.length - 1].agents, "pi (missing), opencode (shipped), codex, claude-code (stale)");
    assert.deepEqual(catalogueRows(readCodexFixture(["--agent", "codex", "--strict"])), codexRows);
    const shippedHome = path2.join(scratch, "shipped-layout");
    fs2.mkdirSync(path2.join(shippedHome, ".claude/skills/local-only-skill"), { recursive: true });
    fs2.writeFileSync(
      path2.join(shippedHome, ".claude/skills/local-only-skill/SKILL.md"),
      "---\nname: local-only-skill\ndescription: Use when keeping local state.\n---\n\nBody.\n"
    );
    result = run(INSTALL, ["list"], { home: shippedHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(catalogueRows(result.output).map((row) => row.group), SKILLS.map(() => "shipped"));
    expectContains(
      result.output,
      `Summary: ${SKILLS.length} shipped, 0 installed, 0 missing, 0 stale; 1 external entries.`,
      "shipped layout summary is wrong"
    );
    const shipped = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: shippedHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(shipped.skills.length, SKILLS.length, "shipped layout row count is wrong");
    for (const row of shipped.skills) {
      assert.deepEqual(row.agents, ["claude-code"], `shipped ${row.name} is labelled with another agent`);
      assert.equal(row.status, "shipped", `shipped ${row.name} is not shipped`);
      assert.equal(row.target, path2.join(shippedHome, ".claude/skills", row.name));
      assert.ok(row.description !== null && row.description.length > 0, `shipped ${row.name} lost its description`);
    }
    assert.deepEqual(shipped.summary, { shipped: SKILLS.length, installed: 0, missing: 0, stale: 0 });
    assert.deepEqual(shipped.external_tools.map((entry) => entry.name), ["local-only-skill"]);
    run(INSTALL, ["list", "--strict"], { home: shippedHome, path: fast, readOnly: true, exitCode: 0 });
    const mixedHome = path2.join(scratch, "mixed-layout");
    linkShippedSkills(mixedHome);
    linkReleaseSkills(mixedHome, ".agents/skills");
    linkReleaseSkills(mixedHome, ".pi/agent/skills", [SKILLS[0]]);
    fs2.mkdirSync(path2.join(mixedHome, ".pi/agent/skills/personal-pi-skill"));
    result = run(INSTALL, ["list"], { home: mixedHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(catalogueRows(result.output).map((row) => row.agents), SKILLS.map(() => "pi, opencode, codex"));
    expectContains(
      result.output,
      `Summary: 0 shipped, ${SKILLS.length * 3} installed, 0 missing, 0 stale; ${MECHANISMS.length + 1} external entries.`,
      "mixed layout summary is wrong"
    );
    const mixed = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: mixedHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(mixed.skills.length, SKILLS.length * 3, "mixed layout row count is wrong");
    assert.deepEqual(
      [...new Set(mixed.skills.map((row) => row.agents[0]))].sort(),
      ["codex", "opencode", "pi"],
      "mixed layout agent labels are wrong"
    );
    for (const row of mixed.skills) {
      const agent = row.agents[0];
      assert.ok(agent !== "claude-code", `mixed ${row.name} invented a Claude Code row`);
      assert.equal(row.status, "installed", `mixed ${agent}/${row.name} is not installed`);
      assert.equal(row.target, path2.join(mixedHome, ".agents/skills", row.name));
    }
    assert.deepEqual(mixed.summary, { shipped: 0, installed: SKILLS.length * 3, missing: 0, stale: 0 });
    const personal = mixed.external_tools.find((entry) => entry.name === "personal-pi-skill");
    assert.ok(personal, "mixed layout hid the unowned entry in the native root");
    assert.equal(personal?.path, path2.join(mixedHome, ".pi/agent/skills/personal-pi-skill"));
    assert.ok(
      !mixed.external_tools.some((entry) => entry.name === SKILLS[0]),
      "mixed layout listed a duplicate release link as external"
    );
    run(INSTALL, ["list", "--strict"], { home: mixedHome, path: fast, readOnly: true, exitCode: 0 });
    const absentHome = path2.join(scratch, "absent-roots");
    fs2.mkdirSync(absentHome);
    result = run(INSTALL, ["list"], { home: absentHome, path: fast, readOnly: true, exitCode: 0 });
    assert.deepEqual(catalogueRows(result.output), []);
    expectContains(
      result.output,
      "Summary: 0 shipped, 0 installed, 0 missing, 0 stale; 0 external entries.",
      "absent listing summary is wrong"
    );
    const absent = JSON.parse(
      run(INSTALL, ["list", "--json"], { home: absentHome, path: fast, readOnly: true, exitCode: 0 }).output
    );
    assert.equal(absent.skills.length, 0, "absent HOME produced skill rows");
    assert.deepEqual(absent.summary, { shipped: 0, installed: 0, missing: 0, stale: 0 });
    assert.equal(absent.external_tools.length, 0, "absent HOME produced external entries");
    run(INSTALL, ["list", "--strict"], { home: absentHome, path: fast, readOnly: true, exitCode: 0 });
  });
  await t.test("discovery report", () => {
    const matrixHome = path2.join(scratch, "matrix");
    let result = run(process.execPath, [DISCOVERY], { home: matrixHome, sandbox: false });
    for (const agent of AGENTS) expectContains(result.output, `${agent}:`, `full discovery omitted ${agent}`);
    for (const agent of AGENTS) {
      const binary = agent === "claude-code" ? "claude" : agent;
      if (installedCommandExists(binary)) {
        expectContains(result.output, "Agent loader: PASS:", `${agent} loader visibility missing`);
      }
    }
    expectContains(result.output, "bundled loadSkills", "pi loader method missing");
    expectContains(result.output, "opencode --pure debug skill", "opencode loader method missing");
    expectContains(result.output, "codex debug prompt-input", "codex loader method missing");
    if (installedCommandExists("claude")) expectContains(result.output, "claude --debug-file", "claude loader method missing");
    assert.equal(fs2.readdirSync(scratch).filter((name) => name.startsWith("em-skills-discovery-")).length, 0);
    result = run(process.execPath, [DISCOVERY, "--home", matrixHome, "--checklist"], { home: matrixHome, sandbox: false });
    for (const agent of AGENTS) expectContains(result.output, `${agent}:`, `existing-HOME discovery omitted ${agent}`);
    for (const skill of SKILLS) expectContains(result.output, `skills/${skill}/SKILL.md`, `checklist omitted ${skill}`);
    for (const [cli, shim] of MECHANISMS) {
      expectContains(result.output, `Intent owner: \`external:${cli}\``, `checklist omitted external owner ${cli}`);
      expectContains(result.output, `Shipped owner skill: \`${shim}\``, `checklist omitted shipped owner skill ${shim}`);
    }
    expectContains(result.output, "~/.agents/skills/lavish/SKILL.md (external, installed by dotfiles)", "checklist invented a local lavish guide");
    const nullOwner = path2.join(scratch, "null-owner");
    fs2.mkdirSync(nullOwner, { recursive: true });
    fs2.cpSync(path2.join(ROOT, "skills"), path2.join(nullOwner, "skills"), { recursive: true });
    copyTool(DISCOVERY, nullOwner);
    fs2.copyFileSync(path2.join(ROOT, "sources.yaml"), path2.join(nullOwner, "sources.yaml"));
    fs2.writeFileSync(
      path2.join(nullOwner, "registry.yaml"),
      fs2.readFileSync(path2.join(ROOT, "registry.yaml"), "utf8").replace('    owner: "external:tasks-axi"', "    owner:")
    );
    result = run(process.execPath, [path2.join(nullOwner, "dist/test-discovery.js"), "--checklist", "--home", matrixHome], {
      home: matrixHome,
      success: false,
      sandbox: false
    });
    expectContains(result.output, "owner", "null-owner checklist lost all diagnostics");
    expectNotContains(result.output, "NoMethodError", "null-owner checklist crashed");
    for (const shape of ["string-entry", "empty-registry", "positive-scalar", "near-miss-scalar"]) {
      let content = fs2.readFileSync(path2.join(ROOT, "registry.yaml"), "utf8");
      if (shape === "string-entry") content = content.replace("  - intent: browser-control\n", "  - broken-entry\n");
      if (shape === "empty-registry") content = "";
      if (shape === "positive-scalar") content = content.replace('    positive:\n      - "Open this page and retain a screenshot, console messages, and network evidence."\n', "    positive: broken\n");
      if (shape === "near-miss-scalar") content = content.replace(`    near_miss:
      - "Review the page's source code without opening a browser."
`, "    near_miss: broken\n");
      fs2.writeFileSync(path2.join(nullOwner, "registry.yaml"), content);
      result = run(process.execPath, [path2.join(nullOwner, "dist/test-discovery.js"), "--checklist", "--home", matrixHome], {
        home: matrixHome,
        success: false,
        sandbox: false
      });
      expectNotContains(result.output, "NoMethodError", `${shape} checklist crashed`);
      expectNotContains(result.output, "unbound variable", `${shape} checklist crashed`);
    }
    run(INSTALL, ["--uninstall"], { home: matrixHome, path: fastPath() });
    result = run(process.execPath, [DISCOVERY, "--home", matrixHome], { home: matrixHome, success: false, sandbox: false });
    expectContains(result.output, `0/${SKILLS.length} links`, "discovery concealed missing links");
    run(INSTALL, ["--agent", "pi,codex", "--agent", "opencode"], { home: matrixHome, path: fastPath() });
    assert.ok(fs2.existsSync(path2.join(matrixHome, ROOT_PATHS.pi, SKILLS[0])));
    assert.ok(fs2.existsSync(path2.join(matrixHome, ROOT_PATHS.codex, SKILLS[0])));
    assert.ok(fs2.existsSync(path2.join(matrixHome, ROOT_PATHS.opencode, SKILLS[0])));
    assert.ok(!fs2.existsSync(path2.join(matrixHome, ROOT_PATHS["claude-code"], SKILLS[0])));
    run(INSTALL, ["--uninstall"], { home: matrixHome, path: fastPath() });
    const piHome = path2.join(scratch, "pi-alias");
    linkShippedSkills(piHome);
    run(PI_ALIAS, [], { home: piHome, path: fastPath() });
    assert.ok(fs2.existsSync(path2.join(piHome, ROOT_PATHS.pi, SKILLS[0])));
    assert.ok(!fs2.existsSync(path2.join(piHome, ROOT_PATHS.codex, SKILLS[0])));
    run(PI_ALIAS, ["--uninstall"], { home: piHome, path: fastPath() });
    const piRoot = path2.join(piHome, ROOT_PATHS.pi);
    fs2.mkdirSync(piRoot, { recursive: true });
    const relativeSource = path2.relative(piRoot, path2.join(ROOT, "skills", SKILLS[0]));
    fs2.symlinkSync(relativeSource, path2.join(piRoot, SKILLS[0]));
    run(INSTALL, ["--agent", "pi"], { home: piHome, path: fastPath() });
    run(INSTALL, ["--agent", "pi", "--check"], { home: piHome, path: fastPath() });
    assert.equal(fs2.readlinkSync(path2.join(piRoot, SKILLS[0])), relativeSource);
    fs2.symlinkSync(path2.join(ROOT, "skills/retired-test-skill"), path2.join(piRoot, "retired-test-skill"));
    run(INSTALL, ["--agent", "pi", "--uninstall"], { home: piHome, path: fastPath() });
    assert.ok(!fs2.existsSync(path2.join(piRoot, "retired-test-skill")));
    const argsHome = path2.join(scratch, "args");
    fs2.mkdirSync(argsHome);
    for (const args of [
      ["--agent", "unknown"],
      ["--agent", "pi,unknown"],
      ["--agent", ""],
      ["--agent", "pi,"],
      ["--agent"],
      ["--check", "--uninstall"],
      ["unexpected"]
    ]) {
      const beforeArgs = snapshot(argsHome);
      result = run(INSTALL, args, { home: argsHome, path: fastPath(), success: false });
      expectContains(result.output, "Usage:", `bad arguments did not print usage: ${args.join(" ")}`);
      assert.deepEqual(snapshot(argsHome), beforeArgs, "invalid arguments wrote files");
    }
    const overrideHome = path2.join(scratch, "overrides");
    linkShippedSkills(overrideHome);
    const overrides = {
      PI_CODING_AGENT_DIR: path2.join(overrideHome, "pi-custom"),
      XDG_CONFIG_HOME: path2.join(overrideHome, "xdg-custom"),
      CODEX_HOME: path2.join(overrideHome, "codex-custom"),
      CLAUDE_CONFIG_DIR: path2.join(overrideHome, "claude-custom")
    };
    run(INSTALL, [], { home: overrideHome, path: fastPath(), overrides });
    for (const [key, directory] of Object.entries(overrides)) {
      const expected = key === "XDG_CONFIG_HOME" ? path2.join(directory, "opencode/skills") : path2.join(directory, "skills");
      for (const skill of SKILLS) assert.ok(fs2.existsSync(path2.join(expected, skill)), `${key} override ignored`);
    }
    run(INSTALL, ["--check"], { home: overrideHome, path: fastPath(), overrides });
    run(INSTALL, ["--uninstall"], { home: overrideHome, path: fastPath(), overrides });
  });
  await t.test("loader visibility edges", () => {
    const probeHome = path2.join(scratch, "probe-home");
    fs2.mkdirSync(probeHome);
    const fakeBin = path2.join(scratch, "fake-claude");
    fs2.mkdirSync(fakeBin);
    fs2.writeFileSync(path2.join(fakeBin, "claude"), "#!/bin/sh\nexit 1\n");
    fs2.chmodSync(path2.join(fakeBin, "claude"), 493);
    const fakePath = `${fakeBin}:/usr/bin:/bin`;
    let result = run(process.execPath, [DISCOVERY], { home: probeHome, path: fakePath, sandbox: false });
    expectContains(result.output, "loader not verified:", "unparseable debug log reported loader visibility");
    const zeroBin = path2.join(scratch, "zero-claude");
    fs2.mkdirSync(zeroBin);
    fs2.writeFileSync(
      path2.join(zeroBin, "claude"),
      `#!/bin/sh
log=
while [ $# -gt 0 ]; do
  case "$1" in
    --debug-file) log=$2; shift 2 ;;
    *) shift ;;
  esac
done
[ -n "$log" ] || exit 1
printf 'Loading skills from: user=%s/.claude/skills, project=[]\\n' "$HOME" > "$log"
printf 'Loaded 0 unique skills (user: 0)\\n' >> "$log"
exit 1
`
    );
    fs2.chmodSync(path2.join(zeroBin, "claude"), 493);
    result = run(process.execPath, [DISCOVERY], {
      home: probeHome,
      path: `${zeroBin}:/usr/bin:/bin`,
      success: false,
      sandbox: false
    });
    expectContains(result.output, `saw 0 of ${SKILLS.length}`, "empty fixture HOME did not report zero loaded skills");
  });
  await t.test("interpreter gate", () => {
    const repo = path2.join(scratch, "gate-repo");
    fs2.mkdirSync(path2.join(repo, "skills/qa"), { recursive: true });
    copyTool(LINT, repo);
    fs2.writeFileSync(
      path2.join(repo, "skills/qa/SKILL.md"),
      "---\nname: qa\ndescription: Use when testing the interpreter gate.\n---\n\nRead the result.\n"
    );
    fs2.writeFileSync(
      path2.join(repo, "registry.yaml"),
      'version: 1\nintents:\n  - intent: qa\n    owner: qa\n    positive:\n      - "qa"\n    near_miss:\n      - "near"\n    project_overrides: []\n'
    );
    fs2.writeFileSync(path2.join(repo, "sources.yaml"), "version: 1\nskills:\n  qa:\n    upstreams: []\n    imported_ideas: []\n    local_changes: []\n    last_reviewed: 2026-10-31\n");
    fs2.writeFileSync(path2.join(repo, "README.md"), `## Historical

The tool once required ${INTERPRETER} 2.6.
`);
    spawnSync("git", ["init", "-q"], { cwd: repo });
    spawnSync("git", ["add", "-A"], { cwd: repo });
    let result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: true, sandbox: false });
    expectNotContains(result.output, "interpreter", "historical section was not exempt");
    fs2.writeFileSync(path2.join(repo, "tool.rb"), "puts :ok\n");
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "tool.rb: tracked interpreter source file", "ruby file was not rejected");
    fs2.rmSync(path2.join(repo, "tool.rb"));
    spawnSync("git", ["rm", "--cached", "-q", "tool.rb"], { cwd: repo });
    fs2.writeFileSync(path2.join(repo, "script"), `#!/usr/bin/env ${INTERPRETER}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "script: interpreter shebang", "ruby shebang was not rejected");
    fs2.rmSync(path2.join(repo, "script"));
    spawnSync("git", ["rm", "--cached", "-q", "script"], { cwd: repo });
    fs2.writeFileSync(path2.join(repo, "README.md"), `Install ${INTERPRETER} 3.2 before running the tests.
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "README.md: documented interpreter dependency", "documented dependency was not rejected");
    for (const variant of ["jruby", "macruby", "rbx", "irb"]) {
      fs2.writeFileSync(path2.join(repo, "README.md"), `Install ${variant} 9.4 for the integration tests.
`);
      spawnSync("git", ["add", "-A"], { cwd: repo });
      result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
      expectContains(
        result.output,
        "README.md: documented interpreter dependency",
        `${variant} documented dependency was not rejected`
      );
    }
    fs2.writeFileSync(path2.join(repo, ".no-mistakes.yaml"), `commands:
  test: |
    ${INTERPRETER} tests/example
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, ".no-mistakes.yaml: documented interpreter dependency", "pipeline dependency was not rejected");
    fs2.writeFileSync(path2.join(repo, "package.json"), `{"scripts":{"test":"${INTERPRETER} tests/tooling_test.rb"}}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "package.json: documented interpreter dependency", "midline package.json invocation was not rejected");
    const toolScript = ["bundle", "exec rspec spec/"].join(" ");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `script: "${toolScript}"
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "midline YAML invocation was not rejected");
    fs2.writeFileSync(
      path2.join(repo, "config.yaml"),
      `name: probe
script: "node run.js && ${INTERPRETER} fallback.rb"
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "chained midline invocation was not rejected");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `script: ${INTERPRETER} tests/foo.rb
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "unquoted YAML value invocation was not rejected");
    fs2.writeFileSync(path2.join(repo, ".no-mistakes.yaml"), `commands:
  test: ${INTERPRETER} tests/example
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, ".no-mistakes.yaml: documented interpreter dependency", "single-line pipeline command was not rejected");
    fs2.rmSync(path2.join(repo, ".no-mistakes.yaml"));
    spawnSync("git", ["rm", "--cached", "-q", ".no-mistakes.yaml"], { cwd: repo });
    const installScript = ["gem", "install rails"].join(" ");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `install: ${installScript}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "YAML value tool invocation was not rejected");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `note: the ${INTERPRETER} tools were removed
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "config.yaml: documented interpreter dependency", "colon prose without a path was not exempt");
    fs2.writeFileSync(path2.join(repo, "README.md"), `We no longer require ${INTERPRETER}.
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "no-longer migration prose was not exempt");
    const cap = INTERPRETER[0].toUpperCase() + INTERPRETER.slice(1);
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer support ${cap} 2.6; install ${cap} 3.2 to run the archived scripts.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "README.md: documented interpreter dependency", "no-longer prose with an install instruction was not rejected");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer use ${INTERPRETER} scripts/lint-skills for the gates.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "README.md: documented interpreter dependency", "no-longer prose with a script path was not rejected");
    fs2.writeFileSync(path2.join(repo, "README.md"), `Not ${INTERPRETER} free; install ${INTERPRETER} 3.2.
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "README.md: documented interpreter dependency", "negated mention with an install instruction was not rejected");
    fs2.writeFileSync(path2.join(repo, "README.md"), `The suite no longer needs ${INTERPRETER}.
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "no-longer needs prose was not exempt");
    fs2.writeFileSync(path2.join(repo, "README.md"), `See: ${INTERPRETER} docs.
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "colon prose ending a sentence was not exempt");
    const toolProse = ["Warning:", ["gem", "stones."].join(" ")].join(" ");
    fs2.writeFileSync(path2.join(repo, "README.md"), `${toolProse}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "colon tool prose ending a sentence was not exempt");
    const dotCommand = ["test:", ["rspec", "."].join(" ")].join(" ");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `${dotCommand}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "bare-dot tool invocation was not rejected");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `test: ${INTERPRETER} .
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "bare-dot interpreter invocation was not rejected");
    const quotedDotCommand = ["script:", `"${["rspec", "."].join(" ")}"`].join(" ");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `${quotedDotCommand}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "quoted bare-dot tool invocation was not rejected");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer need ${INTERPRETER} for the flaky-tool pass.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "hyphenated word after no-longer prose was not exempt");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer require ${INTERPRETER} - see the migration notes.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "standalone dash after no-longer prose was not exempt");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer depend on ${INTERPRETER}, so the repo is dependency-free.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "hyphenated suffix after no-longer prose was not exempt");
    const listCommand = (marker, command, args) => [marker, command, args].filter((part) => part !== "").join(" ");
    for (const [marker, command, args] of [
      ["-", INTERPRETER, "tests/foo.rb"],
      ["-", "bundle", "exec rspec"],
      ["1.", "gem", "install bundler"],
      ["2.", "bundle", "install"],
      ["3.", "rspec", "spec/"]
    ]) {
      fs2.writeFileSync(path2.join(repo, "README.md"), `${listCommand(marker, command, args)}
`);
      spawnSync("git", ["add", "-A"], { cwd: repo });
      result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
      expectContains(result.output, "README.md: documented interpreter dependency", `list invocation ${marker} was not rejected`);
    }
    for (const prefix of ["sudo", "env", "nohup", "time", ["sudo", "env", "nohup"].join(" ")]) {
      const prefixed = [prefix, "gem", "install rails"].join(" ");
      fs2.writeFileSync(path2.join(repo, "README.md"), `${prefixed}
`);
      spawnSync("git", ["add", "-A"], { cwd: repo });
      result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
      expectContains(result.output, "README.md: documented interpreter dependency", `prefixed invocation ${prefix} was not rejected`);
    }
    const prefixedInterpreter = ["sudo", INTERPRETER, "script.rb"].join(" ");
    fs2.writeFileSync(path2.join(repo, "README.md"), `${prefixedInterpreter}
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "README.md: documented interpreter dependency", "prefixed interpreter invocation was not rejected");
    const yamlListScript = ["script:", "", "- " + INTERPRETER + " tests/foo.rb", ""].join("\n");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), yamlListScript);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "config.yaml: documented interpreter dependency", "YAML list invocation was not rejected");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer use ${INTERPRETER} (see https://example.com/migration).
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "URL after no-longer prose was not exempt");
    const sibling = INTERPRETER.replace(/^r/, "j");
    fs2.writeFileSync(
      path2.join(repo, "README.md"),
      `We no longer need ${INTERPRETER} and/or ${sibling} for the gates.
`
    );
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "README.md: documented interpreter dependency", "prose slash conjunction after no-longer was not exempt");
    fs2.writeFileSync(path2.join(repo, "config.yaml"), `note: "the ${INTERPRETER} tools were replaced"
`);
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectNotContains(result.output, "config.yaml: documented interpreter dependency", "quoted prose mention was not exempt");
    fs2.rmSync(path2.join(repo, "package.json"));
    fs2.rmSync(path2.join(repo, "config.yaml"));
    spawnSync("git", ["rm", "--cached", "-q", "package.json", "config.yaml"], { cwd: repo });
    fs2.writeFileSync(path2.join(repo, "stray.sh"), "#!/bin/sh\nexit 0\n");
    spawnSync("git", ["add", "-A"], { cwd: repo });
    result = run(process.execPath, [path2.join(repo, "dist/lint-skills.js")], { success: false, sandbox: false });
    expectContains(result.output, "stray.sh: stray shell tooling", "stray shell tooling was not rejected");
  });
});
function installedCommandExists(name) {
  try {
    installedCommand(name);
    return true;
  } catch {
    return false;
  }
}
