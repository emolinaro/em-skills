// Tracked-tree interpreter gate. It rejects Ruby source, Ruby shebangs,
// documentation that tells a reader to install or run Ruby, and stray shell
// tooling beside the TypeScript tools.
//
// Narrow historical exemption: inside a Markdown file, a section whose heading
// contains "Historical" or "History" is exempt from the documentation scan
// until the next heading of the same or higher level. Shebangs, source-file
// extensions, and stray shell tooling are never exempt.
//
// The gate implementation and its lint bundle necessarily contain the
// prohibition patterns, so their own contents are exempt from the content scan.
// They are never exempt from the filename or shebang checks.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const SELF_EXEMPT = new Set([
  "tools/lib/interpreter-gate.ts",
  "dist/lint-skills.js",
]);

const SHELL_ALLOWLIST = new Set([
  "install/skills",
  "install/pi",
  "scripts/verify-mechanisms",
  "skills/skills-inventory/scripts/inventory.sh",
]);

const RUBY_SHEBANG = /^#!.*\b(?:ruby|jruby|macruby|rbx|irb)\b/i;
const SHELL_SHEBANG = /^#!.*\b(?:sh|bash|dash|zsh|ksh)\b/i;
const SHELL_EXTENSION = /\.(?:sh|bash|zsh|ksh)$/i;
const RUBY_SOURCE = /\.rb$/i;
const RUBY_DEPENDENCY_FILE = /^(?:Gemfile|Rakefile|config\.ru|Vagrantfile|Thorfile|Guardfile|Puppetfile|Berksfile|Capfile|.+\.gemspec)$/i;
const RUBY_WORD = /\b(?:ruby|jruby|macruby|rbx|irb)\b/i;
const NEGATIVE_RUBY =
  /\b(?:no\s+longer(?:\s+\w+){1,3}|no|not|without|never)\s+(?:a\s+)?(?:ruby|jruby|macruby|rbx|irb)\b/i;
const DEPENDENCY_VERB =
  /\b(?:install|installing|installed|require|requires|required|dependency|dependencies|run|running|exec|execute|use|using|need|needs|needed)\b/i;
const RUBY_COMMAND =
  /(?:^\s*|[$>]\s*|[-*+]\s+|\d+[.)]\s+|(?:(?:sudo|env|nohup|time|xargs)\s+)+|&&|\|\||;\s*|\|\s*|\$\()(?:ruby|jruby|macruby|rbx|irb)(?:\s|$)|["'`](?:ruby|jruby|macruby|rbx|irb)(?=\s+[^\s]*[\/\-]|\s+[^\s]*\.[^\s"'`]+|\s+\.(?=\s|["'`]|$)|\s*$)|:\s+(?:ruby|jruby|macruby|rbx|irb)(?=\s+[^\s]*[\/\-]|\s+[^\s]*\.[^\s"'`]+|\s+\.(?=\s|["'`]|$)|\s*$)/i;
const RUBY_TOOL_COMMAND =
  /(?:^\s*|[$>]\s*|[-*+]\s+|\d+[.)]\s+|(?:(?:sudo|env|nohup|time|xargs)\s+)+|&&|\|\||;\s*|\|\s*|\$\()(?:bundle|gem|rake|rspec|minitest)(?:\s|$)|["'`](?:bundle|gem|rake|rspec|minitest)(?=\s+(?:exec|install|update)|\s+[^\s]*[\/\-]|\s+[^\s]*\.[^\s"'`]+|\s+\.(?=\s|["'`]|$)|\s*$)|:\s+(?:bundle|gem|rake|rspec|minitest)(?=\s+(?:exec|install|update)|\s+[^\s]*[\/\-]|\s+[^\s]*\.[^\s"'`]+|\s+\.(?=\s|["'`]|$)|\s*$)/i;
const RUBY_VERSION = /\b(?:ruby|jruby|macruby|rbx|irb)\s*[><=~]*\s*\d/i;
const RUBY_PACKAGE = /\b(?:ruby|jruby|macruby|rbx|irb)\b.*\b(?:gem|bundler|bundle|rake|rspec|minitest)\b/i;

function trackedFiles(root: string): string[] {
  const result = spawnSync("git", ["-C", root, "ls-files", "-z"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`${root} is not a git checkout`);
  }
  return result.stdout.split("\0").filter((value) => value !== "");
}

function readText(file: string): string | undefined {
  try {
    const buffer = fs.readFileSync(file);
    if (buffer.includes(0)) return undefined;
    return buffer.toString("utf8");
  } catch {
    return undefined;
  }
}

function dependencyLine(line: string): boolean {
  const span = NEGATIVE_RUBY.exec(line);
  if (span !== null) {
    const after = line
      .slice(span.index + span[0].length - 1)
      .replace(/https?:\/\/\S+|www\.\S+/g, " ");
    if (!/\s\S*\/\S*[.\-]|\s--?\S|\s\.(?=\s|$)/.test(after)) {
      const remainder = line.slice(0, span.index) + line.slice(span.index + span[0].length);
      return dependencyLine(remainder);
    }
  }
  if (RUBY_COMMAND.test(line) || RUBY_TOOL_COMMAND.test(line)) return true;
  if (!RUBY_WORD.test(line)) return false;
  if (DEPENDENCY_VERB.test(line)) return true;
  if (RUBY_VERSION.test(line)) return true;
  if (RUBY_PACKAGE.test(line)) return true;
  return false;
}

export function checkInterpreter(root: string): string[] {
  const violations: string[] = [];
  for (const relative of trackedFiles(root)) {
    const file = path.join(root, relative);
    let readable = false;
    try {
      readable = fs.statSync(file).isFile();
    } catch {
      readable = false;
    }

    if (RUBY_SOURCE.test(relative)) {
      violations.push(`${relative}: tracked interpreter source file`);
    }
    if (RUBY_DEPENDENCY_FILE.test(path.basename(relative))) {
      violations.push(`${relative}: tracked interpreter dependency file`);
    }
    if (!readable) continue;
    const firstLine = readFirstLine(file) ?? "";
    if (SHELL_EXTENSION.test(relative) || SHELL_SHEBANG.test(firstLine)) {
      if (!SHELL_ALLOWLIST.has(relative)) {
        violations.push(`${relative}: stray shell tooling`);
      }
    }

    const text = readText(file);
    if (text === undefined) continue;
    if (RUBY_SHEBANG.test(firstLine)) {
      violations.push(`${relative}: interpreter shebang`);
    }
    if (SELF_EXEMPT.has(relative)) continue;

    let inHistory = false;
    let historyLevel = 0;
    const lines = text.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (relative.endsWith(".md")) {
        const heading = /^(#{1,6})\s+/.exec(line);
        if (heading) {
          const level = heading[1]?.length ?? 0;
          const lower = line.toLowerCase();
          if (lower.includes("historical") || lower.includes("history")) {
            inHistory = true;
            historyLevel = level;
          } else if (inHistory && level <= historyLevel) {
            inHistory = false;
          }
        }
      }
      if (inHistory) continue;
      if (dependencyLine(line)) {
        violations.push(`${relative}: documented interpreter dependency at line ${index + 1}`);
      }
    }
  }
  return violations;
}

function readFirstLine(file: string): string | undefined {
  try {
    const buffer = fs.readFileSync(file);
    const end = buffer.indexOf(10);
    return buffer.subarray(0, end === -1 ? buffer.length : end).toString("utf8");
  } catch {
    return undefined;
  }
}
