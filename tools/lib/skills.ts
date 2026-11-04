// Path and link contracts shared by the offline discovery report and tooling
// tests. install/skills implements the same contracts in Bash; keep the two in
// agreement. The installer stays shell so it can run before dotfiles exists.

import fs from "node:fs";
import path from "node:path";

export const AGENTS = ["pi", "opencode", "codex", "claude-code"] as const;
export type Agent = (typeof AGENTS)[number];

export interface SkillDirectory {
  name: string;
  directory: string;
  skillFile: string;
}

export interface UserRoots {
  pi: string;
  opencode: string;
  codex: string;
  "claude-code": string;
}

export interface ProjectRoots {
  pi: string[];
  opencode: string[];
  codex: string[];
  "claude-code": string[];
}

export function absolutePath(value: string, label: string, home?: string): string {
  let candidate = value;
  if (home !== undefined && /^~(?:\/|$)/.test(candidate)) {
    candidate = home + candidate.slice(1);
  }
  if (!path.isAbsolute(candidate)) {
    throw new Error(`${label} must be an absolute path`);
  }
  return path.normalize(candidate);
}

function isDirectory(value: string): boolean {
  try {
    return fs.statSync(value).isDirectory();
  } catch {
    return false;
  }
}

export function userRoots(env: NodeJS.ProcessEnv = process.env): UserRoots {
  const homeValue = env.HOME;
  if (homeValue === undefined || homeValue === "") {
    throw new Error("HOME must be an absolute path");
  }
  let home = absolutePath(homeValue, "HOME");
  if (isDirectory(home)) {
    home = fs.realpathSync(home);
  }

  const configured = (key: string, fallback: string): string => {
    const value = env[key];
    return value === undefined || value === "" ? fallback : absolutePath(value, key, home);
  };

  return {
    pi: path.join(configured("PI_CODING_AGENT_DIR", path.join(home, ".pi/agent")), "skills"),
    opencode: path.join(configured("XDG_CONFIG_HOME", path.join(home, ".config")), "opencode/skills"),
    codex: path.join(configured("CODEX_HOME", path.join(home, ".codex")), "skills"),
    "claude-code": path.join(configured("CLAUDE_CONFIG_DIR", path.join(home, ".claude")), "skills"),
  };
}

export function projectRoots(project: string): ProjectRoots {
  const base = absolutePath(project, "project");
  return {
    pi: [path.join(base, ".pi/skills"), path.join(base, ".agents/skills")],
    opencode: [
      path.join(base, ".opencode/skills"),
      path.join(base, ".agents/skills"),
      path.join(base, ".claude/skills"),
    ],
    codex: [path.join(base, ".agents/skills")],
    "claude-code": [path.join(base, ".claude/skills")],
  };
}

export function skills(root: string): SkillDirectory[] {
  const source = path.join(root, "skills");
  const entries = fs.readdirSync(source, { withFileTypes: true });
  const result: SkillDirectory[] = [];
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
  result.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  return result;
}

// Walk root and every parent to '/', rejecting a symlinked or non-directory
// component. This prevents an override from redirecting writes through a link.
export function validateRoot(root: string): void {
  let component = path.normalize(root);
  for (;;) {
    let stat: fs.Stats | undefined;
    try {
      stat = fs.lstatSync(component);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ENOENT" && code !== "ENOTDIR") throw error;
    }
    if (stat?.isSymbolicLink()) {
      throw new Error(`refusing symlinked config component ${component}`);
    }
    if (stat && !stat.isDirectory()) {
      throw new Error(`config component is not a directory: ${component}`);
    }
    const parent = path.dirname(component);
    if (parent === component) break;
    component = parent;
  }
}

export function correctLink(target: string, source: SkillDirectory): boolean {
  try {
    const targetStat = fs.lstatSync(target);
    if (!targetStat.isSymbolicLink()) return false;
    if (!fs.statSync(path.join(target, "SKILL.md")).isFile()) return false;
    return fs.realpathSync(target) === fs.realpathSync(source.directory);
  } catch {
    return false;
  }
}
