// Portable skill and metadata lint. The installer stays Bash; this tool needs
// the Node runtime that the dotfiles setup already provides.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkInterpreter } from "./lib/interpreter-gate";
import { isPsychDate, isPsychFloat, psychParse, psychTypedKeys, rubyNumericEquals } from "./lib/psych-yaml";
import { type SkillDirectory } from "./lib/skills";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_ROOT = path.join(ROOT, "skills");
const MAX_LINES = 200;
const MAX_WORDS = 1500;
const PORTABLE_KEYS = new Set(["name", "description"]);

const errors: string[] = [];

function relative(file: string): string {
  return path.relative(ROOT, file).split(path.sep).join("/");
}

function firstLine(value: unknown): string {
  const text = value instanceof Error ? value.message : String(value);
  return text.split(/\r?\n/, 1)[0].trim();
}

function lineCount(content: string): number {
  if (content === "") return 0;
  return content.split("\n").length - (content.endsWith("\n") ? 1 : 0);
}

function wordCount(content: string): number {
  return (content.match(/\S+/g) ?? []).length;
}

function parseYaml(file: string): unknown | undefined {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
  try {
    return psychParse(text, { datePermitted: true });
  } catch (error) {
    errors.push(`${relative(file)}: invalid YAML: ${firstLine(error)}`);
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return !isPsychFloat(value) && !isPsychDate(value);
}

function walkFiles(
  root: string,
  predicate: (file: string) => boolean,
  skipDirectory?: (directory: string) => boolean,
): string[] {
  const result: string[] = [];
  if (!fs.existsSync(root)) return result;
  const visit = (directory: string): void => {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (skipDirectory?.(file)) continue;
        visit(file);
      } else {
        let isFile = false;
        try {
          isFile = fs.statSync(file).isFile();
        } catch {
          isFile = false;
        }
        if (isFile && predicate(file)) result.push(file);
      }
    }
  };
  visit(root);
  result.sort();
  return result;
}

function countDuplicates(values: unknown[]): Map<unknown, number> {
  const counts = new Map<unknown, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function skillsRootPresent(): boolean {
  try {
    return fs.statSync(SKILLS_ROOT).isDirectory();
  } catch {
    return false;
  }
}

function lintSkillDirectories(): SkillDirectory[] {
  if (!skillsRootPresent()) return [];
  const result: SkillDirectory[] = [];
  for (const entry of fs.readdirSync(SKILLS_ROOT, { withFileTypes: true })) {
    const directory = path.join(SKILLS_ROOT, entry.name);
    let isDirectory = false;
    try {
      isDirectory = fs.statSync(directory).isDirectory();
    } catch {
      isDirectory = false;
    }
    if (!isDirectory) continue;
    result.push({ name: entry.name, directory, skillFile: path.join(directory, "SKILL.md") });
  }
  result.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  return result;
}

function checkFrontmatter(skill: SkillDirectory): void {
  const label = `skills/${skill.name}/SKILL.md`;
  let skillFilePresent = false;
  try {
    skillFilePresent = fs.statSync(skill.skillFile).isFile();
  } catch {
    skillFilePresent = false;
  }
  if (!skillFilePresent) {
    errors.push(`${label}: missing`);
    return;
  }
  const content = fs.readFileSync(skill.skillFile, "utf8");
  const lines = lineCount(content);
  const words = wordCount(content);
  if (lines > MAX_LINES) errors.push(`${label}: ${lines} lines exceeds ${MAX_LINES}`);
  if (words > MAX_WORDS) errors.push(`${label}: ${words} words exceeds ${MAX_WORDS}`);

  if (!content.startsWith("---\n")) {
    errors.push(`${label}: frontmatter must begin on line 1`);
    return;
  }
  const rawLines = content.split("\n");
  let closing = -1;
  for (let index = 1; index < rawLines.length - 1; index += 1) {
    if (rawLines[index] === "---") {
      closing = index;
      break;
    }
  }
  if (closing === -1) {
    errors.push(`${label}: frontmatter is not closed`);
    return;
  }
  const frontmatterText = rawLines.slice(1, closing).join("\n");

  const keyNames = [...frontmatterText.matchAll(/^([A-Za-z0-9_-]+):/gm)].map((match) => match[1]);
  const counts = countDuplicates(keyNames);
  for (const [key, count] of counts) {
    if (count > 1) errors.push(`${label}: duplicate frontmatter key ${key}`);
  }

  let frontmatter: unknown;
  try {
    frontmatter = psychParse(frontmatterText, { datePermitted: false });
  } catch (error) {
    errors.push(`${label}: invalid frontmatter: ${firstLine(error)}`);
    return;
  }
  if (!isRecord(frontmatter)) {
    errors.push(`${label}: frontmatter must be a mapping`);
    return;
  }

  for (const key of Object.keys(frontmatter)) {
    if (!PORTABLE_KEYS.has(key)) {
      errors.push(`${label}: non-portable frontmatter key ${key}`);
    }
  }

  const declaredName = typeof frontmatter.name === "string" ? frontmatter.name : undefined;
  const description = typeof frontmatter.description === "string" ? frontmatter.description : undefined;
  if (declaredName !== skill.name) errors.push(`${label}: name must equal directory`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skill.name)) {
    errors.push(`${label}: invalid capability name`);
  }
  if (skill.name.length > 64) errors.push(`${label}: name exceeds 64 characters`);

  if (description === undefined || description.trim() === "") {
    errors.push(`${label}: description is required`);
  } else {
    if (!description.startsWith("Use when")) {
      errors.push(`${label}: description must start with 'Use when'`);
    }
    if (description.length > 1024) {
      errors.push(`${label}: description exceeds 1,024 characters`);
    }
  }
}

const portabilityPatterns: Array<[string, RegExp]> = [
  ["agent-specific harness name", /\b(?:pi|codex|claude(?:[ -]code)?|opencode)\b/i],
  [
    "agent-specific config path",
    /(?:^|[\s`"'/(~])\.(?:pi|claude|codex|opencode|agents)(?:[/\\]|\b)|\.config[/\\]opencode\b|\b(?:CLAUDE|GEMINI)\.md\b|\b(?:PI_CODING_AGENT_DIR|CLAUDE_CONFIG_DIR|CODEX_HOME|OPENCODE_CONFIG_DIR)\b/,
  ],
  [
    "agent-specific tool name",
    /\b(?:Bash|Glob|Grep|Task|TodoWrite|TodoRead|WebFetch|WebSearch|MultiEdit|exec_command|write_stdin|apply_patch)\b|`(?:Read|Write|Edit)`|\b(?:Read|Write|Edit)\s*\(|\b(?:Read|Write|Edit|Skill)\s+tool\b|\b(?:[Uu][Ss][Ee]|[Uu][Ss][Ii][Nn][Gg]|[Cc][Aa][Ll][Ll]|[Ii][Nn][Vv][Oo][Kk][Ee]|[Vv][Ii][Aa]|[Ww][Ii][Tt][Hh])\s+(?:the\s+)?(?:Read|Write|Edit|Skill)\b|\/skill:|\bfunctions\.exec\b/,
  ],
  ["router or bootstrap dependency", /\b(?:router|bootstrap|SessionStart|using-superpowers)\b/i],
];

function checkPortability(): void {
  for (const file of walkFiles(SKILLS_ROOT, () => true)) {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      for (const [label, pattern] of portabilityPatterns) {
        const match = lines[index].match(pattern);
        if (match) errors.push(`${relative(file)}:${index + 1}: ${label}: ${match[0]}`);
      }
    }
  }
}

const mechanismPatterns: Array<[string, RegExp]> = [
  [
    "chrome-devtools-axi",
    /\b(?:open|navigate|go|drive|automate|inspect|browse|visit|view|test|exercise|control|use|click|fill|submit|type|enter|press|tap|select|clear|check|uncheck|toggle|hover|scroll|reload|refresh|upload|download|screenshot|log\s+in|sign\s+in)\b[^.!?;\n]*\b(?:browsers?|webpages?|websites?|web\s+pages?|web\s+flows?|web\s+sites?|web\s+apps?|checkouts?|log-?ins?)\b|\b(?:capture|take|save)\b[^.!?;\n]*\b(?:screenshots?|snapshots?)\b|\bbrowser\s+for\s+web\b/i,
  ],
  [
    "gh-axi",
    /\b(?:use|read|fetch|inspect|list|open|create|update|edit|review|check|query|close|merge|comment|publish|approve|label|assign|reopen|triage|submit|unlock|transfer|pin|unpin|delete)\b[^.!?;\n]*\b(?:forge|github|gitlab|pull[ -]requests?|PRs?)\b|\b(?:fetch|list|file|close|create|update|edit|comment|approve|label|assign|reopen|submit)\b[^.!?;\n]*\bissues?\b|\bgh\s+(?:pr|issue|api|run|repo)\b/i,
  ],
  [
    "lavish-axi",
    /\b(?:open|create|build|show|use|present)\b[^.!?;\n]*\b(?:visual|interactive|comparison)\s+review\s+surfaces?\b/i,
  ],
  ["quota-axi", /\b(?:read|check|inspect|query|fetch|get|show|monitor)\b[^.!?;\n]*\bquotas?\b|\bquota\s+(?:reads?|readings?)\b/i],
  [
    "tasks-axi",
    /\b(?:read|check|inspect|query|fetch|get|list|show|update|edit|triage|manage|add|remove)\b[^.!?;\n]*\bbacklog\b|\bbacklog\s+state\b/i,
  ],
];

function stripMechanismLine(line: string): string {
  return line
    .replace(/(?:\.\.?\/)[^\s.!?;]*(?:\.[^\s.!?;]+)*/g, " ")
    .replace(/(?:https?:\/\/|www\.)(?:[^\s.!?;]|[.!?;](?=\S))*/g, " ")
    .replace(/\b(?:e\.g|i\.e)\./gi, " ")
    .replace(/\b[A-Za-z](?:\.[A-Za-z])+\.(?=(?:\s+[A-Z0-9])|\s*$)/g, ". ")
    .replace(/\b[A-Za-z](?:\.[A-Za-z])+\./g, " ")
    .replace(/\b[\w-]+(?:\.[\w-]+)+\b/g, " ");
}

function checkMechanisms(): void {
  for (const file of walkFiles(SKILLS_ROOT, (candidate) => candidate.endsWith(".md"))) {
    const content = fs.readFileSync(file, "utf8");
    const body = content.replace(/^---\n[\s\S]*?\n---\n/, (metadata) =>
      "\n".repeat((metadata.match(/\n/g) ?? []).length),
    );
    for (const [owner, pattern] of mechanismPatterns) {
      const mention = new RegExp(`(?<![\\w-])${owner.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
      if (mention.test(body)) continue;
      const lines = body.split("\n");
      let reported = false;
      for (let index = 0; index < lines.length && !reported; index += 1) {
        const stripped = stripMechanismLine(lines[index]);
        const operational = stripped.split(/[.!?;]/).flatMap((clause) => {
          const parts = clause.split(
            /\b(?:do not|don't|must not|must never|should not|shall not|may not|cannot|never|stop before|pause before|does not authorize)\b[^,]*/i,
          );
          const [head, ...tails] = parts;
          return [head, ...tails.filter((tail) => /(?:instead|but|rather|alternatively)\b/i.test(tail))];
        });
        if (operational.some((clause) => pattern.test(clause))) {
          errors.push(`${relative(file)}:${index + 1}: mechanism owner required: ${owner}`);
          reported = true;
        }
      }
    }
  }
}

function checkReferences(skillsList: SkillDirectory[]): void {
  for (const skill of skillsList) {
    for (const file of walkFiles(skill.directory, (candidate) => candidate.endsWith(".md"))) {
      const content = fs.readFileSync(file, "utf8");
      for (const match of content.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
        const rawTarget = match[1];
        const target = rawTarget.trim().split("#", 2)[0];
        if (target === "" || /^(?:https?:|mailto:)/.test(target)) continue;
        const label = relative(file);
        if (path.basename(file) !== "SKILL.md") {
          errors.push(`${label}: references may not link to another local file`);
          continue;
        }
        if (path.isAbsolute(target) || target.split("/").includes("..")) {
          errors.push(`${label}: reference must stay one hop inside the skill: ${rawTarget}`);
          continue;
        }
        const resolved = path.resolve(path.dirname(file), target);
        if (!fs.existsSync(resolved)) {
          errors.push(`${label}: dangling reference ${rawTarget}`);
        }
      }
    }
  }
}

function checkRegistry(): { valid: boolean; intents: number } {
  const file = path.join(ROOT, "registry.yaml");
  if (!fs.existsSync(file)) {
    errors.push("registry.yaml: missing or unreadable");
    return { valid: false, intents: 0 };
  }
  const registry = parseYaml(file);
  if (registry === undefined || registry === null) {
    errors.push("registry.yaml: missing or unreadable");
    return { valid: false, intents: 0 };
  }
  if (!isRecord(registry) || !Array.isArray(registry.intents)) {
    errors.push("registry.yaml: intents must be a list");
    return { valid: false, intents: 0 };
  }

  const intents = registry.intents as unknown[];
  const intentNames = intents
    .map((entry) => (isRecord(entry) && entry.intent !== null && entry.intent !== undefined ? entry.intent : undefined))
    .filter((value) => value !== undefined);
  for (const [intent, count] of countDuplicates(intentNames)) {
    if (count > 1) errors.push(`registry.yaml: duplicate intent owner for ${intent}`);
  }

  const skillNames = new Set(lintSkillDirectories().map((skill) => skill.name));
  const registeredSkills: string[] = [];
  for (let index = 0; index < intents.length; index += 1) {
    const entry = intents[index];
    const label = `registry.yaml: intents[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${label} must be a mapping`);
      continue;
    }
    const intent = typeof entry.intent === "string" ? entry.intent : "";
    const owner = typeof entry.owner === "string" ? entry.owner : "";
    const guide = entry.guide;
    const ownerSkill = entry.owner_skill;
    const guideTruthy = guide !== undefined && guide !== null && guide !== false;
    const ownerSkillTruthy = ownerSkill !== undefined && ownerSkill !== null && ownerSkill !== false;
    if (intent === "") errors.push(`${label}: intent is required`);
    if (owner === "") errors.push(`${label}: owner is required`);
    if (!Array.isArray(entry.positive) || entry.positive.length === 0) {
      errors.push(`${label}: positive prompts are required`);
    }
    if (!Array.isArray(entry.near_miss) || entry.near_miss.length === 0) {
      errors.push(`${label}: near_miss prompts are required`);
    }
    if (!Array.isArray(entry.project_overrides)) {
      errors.push(`${label}: project_overrides must be a list`);
    }

    if (owner.startsWith("external:")) {
      if (!guideTruthy && !ownerSkillTruthy) {
        errors.push(`${label}: external owner requires a local guide or shipped owner_skill`);
      }
      if (guideTruthy && !(typeof guide === "string" && skillNames.has(guide))) {
        errors.push(`${label}: unknown local guide ${guide}`);
      }
      if (ownerSkillTruthy && !(typeof ownerSkill === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ownerSkill))) {
        errors.push(`${label}: invalid shipped owner_skill`);
      }
      if (typeof guide === "string") registeredSkills.push(guide);
    } else if (typeof entry.owner === "string") {
      if (!skillNames.has(owner)) errors.push(`${label}: owner ${owner} is not a skill`);
      if (guideTruthy) errors.push(`${label}: guide is only valid for an external owner`);
      registeredSkills.push(owner);
    }
  }

  for (const [skill, count] of countDuplicates(registeredSkills)) {
    if (count > 1) errors.push(`registry.yaml: skill ${skill} appears in ${count} intent records`);
  }
  const registered = new Set(registeredSkills);
  for (const skill of skillNames) {
    if (!registered.has(skill)) errors.push(`registry.yaml: skill ${skill} has no intent record`);
  }
  return { valid: true, intents: intents.length };
}

function checkSources(registry: { valid: boolean; intents: number }): void {
  const file = path.join(ROOT, "sources.yaml");
  if (!fs.existsSync(file)) {
    errors.push("sources.yaml: missing or unreadable");
    return;
  }
  const sources = parseYaml(file);
  if (sources === undefined || sources === null) {
    errors.push("sources.yaml: missing or unreadable");
    return;
  }
  if (!isRecord(sources) || !isRecord(sources.skills)) {
    errors.push("sources.yaml: skills must be a mapping");
    return;
  }

  const skillNames = new Set(lintSkillDirectories().map((skill) => skill.name));
  const sourceNames = psychTypedKeys(sources.skills) ?? Object.keys(sources.skills);
  for (const skill of skillNames) {
    if (!sourceNames.some((name) => name === skill)) {
      errors.push(`sources.yaml: missing provenance for ${skill}`);
    }
  }
  for (const skill of sourceNames) {
    if (!skillNames.has(skill as string)) {
      errors.push(`sources.yaml: provenance has no skill directory for ${skill}`);
    }
  }

  if (!registry.valid) return;
  const registryValue = parseYaml(path.join(ROOT, "registry.yaml"));
  if (!isRecord(registryValue) || !Array.isArray(registryValue.intents)) return;
  const externalTools = isRecord(sources.external_tools) ? sources.external_tools : {};
  const externalToolKeys = psychTypedKeys(externalTools);
  for (const entry of registryValue.intents) {
    if (!isRecord(entry)) continue;
    const ownerSkill = entry.owner_skill;
    if (ownerSkill === undefined || ownerSkill === null || ownerSkill === false) continue;
    const owner = typeof entry.owner === "string" ? entry.owner : "";
    const tool = owner.replace(/^external:/, "");
    let source: Record<string, unknown> | undefined;
    if (externalToolKeys !== undefined) {
      const toolKey = externalToolKeys.find((key) => key === tool);
      if (toolKey !== undefined && isRecord(externalTools[String(toolKey)])) {
        source = externalTools[String(toolKey)] as Record<string, unknown>;
      }
    } else if (isRecord(externalTools[tool])) {
      source = externalTools[tool] as Record<string, unknown>;
    }
    if (!source || !rubyNumericEquals(source.owner_skill, ownerSkill)) {
      errors.push(`sources.yaml: external owner ${tool} must record shipped owner_skill ${ownerSkill}`);
    }
  }
}

function checkRepositoryWide(): void {
  for (const file of walkFiles(ROOT, () => true, (directory) => {
    const name = path.basename(directory);
    return name === "node_modules" || name === ".git";
  })) {
    const rel = relative(file);
    if (rel.split("/").includes(".git")) continue;
    const content = fs.readFileSync(file, "utf8");
    if (content.includes("\u2014")) errors.push(`${rel}: contains an em dash`);
    if (/\/(?:Users|home)\/[^/\s]+\//.test(content) || /[A-Za-z]:\\Users\\[^\\\s]+/i.test(content)) {
      errors.push(`${rel}: contains an absolute personal path`);
    }
  }
}

function main(): number {
  const skillsList = lintSkillDirectories();
  if (!skillsRootPresent()) errors.push("skills/: missing skill root");

  for (const skill of skillsList) checkFrontmatter(skill);
  if (skillsRootPresent()) {
    checkPortability();
    checkMechanisms();
    checkReferences(skillsList);
  }

  const registry = checkRegistry();
  checkSources(registry);
  checkRepositoryWide();
  try {
    errors.push(...checkInterpreter(ROOT));
  } catch (error) {
    if (!/not a git checkout/.test(firstLine(error))) throw error;
  }

  if (errors.length === 0) {
    console.log(`lint-skills: OK (${skillsList.length} skills, ${registry.intents} intents)`);
    return 0;
  }
  console.error(`lint-skills: ${errors.length} error(s)`);
  for (const error of errors) console.error(`- ${error}`);
  return 1;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`lint-skills: ${firstLine(error)}`);
  process.exitCode = 1;
}
