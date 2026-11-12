#!/usr/bin/env node
// Verify the probe inputs are readable by the probe container user.
//
// Arguments: <skills-root> <workspace-root> <expected-skill>...
// Exits non-zero and names every unreadable path so the harness can fail loudly.

import fs from "node:fs";
import path from "node:path";

const [skillsRoot, workspaceRoot, ...expectedSkills] = process.argv.slice(2);
const unreadable = new Set();

function check(file) {
  try {
    fs.accessSync(file, fs.constants.R_OK);
  } catch {
    unreadable.add(file);
  }
}

let skills = [];
try {
  skills = fs.readdirSync(skillsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory());
} catch {
  unreadable.add(skillsRoot);
}

for (const entry of skills) {
  check(path.join(skillsRoot, entry.name, "SKILL.md"));
}
for (const skill of expectedSkills) {
  check(path.join(skillsRoot, skill, "SKILL.md"));
}

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    unreadable.push(dir);
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else check(full);
  }
}

walk(workspaceRoot);

if (unreadable.size > 0) {
  for (const file of unreadable) process.stderr.write(`unreadable: ${file}\n`);
  process.exit(1);
}

process.stdout.write(`readable: ${skills.length} skills, ${workspaceRoot}\n`);
