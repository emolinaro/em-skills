#!/usr/bin/env node
// Prove the mechanism owners resolve inside the proof container.
//
// Output is tab separated so the harness can parse it without another runtime:
//   id <TAB> exit-code <TAB> version token, or first 300 characters of combined output

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHECK_TIMEOUT_MS = 30000;
const OUTPUT_LIMIT = 300;
const VERSION_PATTERN = /[0-9]+\.[0-9]+\.[0-9]+[^\s]*/;

const home = process.env.HOME ?? "";
const env = {
  ...process.env,
  PATH: `${path.join(home, ".local", "bin")}:${process.env.PATH ?? ""}`,
  LAVISH_AXI_STATE_DIR: path.join(home, ".lavish-state"),
  LAVISH_AXI_TELEMETRY: "0",
};

function run(id, command, args, { version = false } = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    env,
    timeout: CHECK_TIMEOUT_MS,
    killSignal: "SIGTERM",
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  let code = result.status;
  if (result.error?.code === "ENOENT") code = 127;
  else if (result.signal) code = 124;
  else if (code === null) code = 1;
  const text = version
    ? (output.match(VERSION_PATTERN)?.[0] ?? "")
    : Array.from(output.replace(/\n+$/, "").replace(/[\n\t]/g, " ")).slice(0, OUTPUT_LIMIT).join("");
  process.stdout.write(`${id}\t${code}\t${text}\n`);
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), "proof-mechanisms-"));
const originalCwd = process.cwd();
try {
  spawnSync("git", ["init", "-q", path.join(work, "repo")], { encoding: "utf8", env });
  process.chdir(path.join(work, "repo"));

  run("treehouse-version", "treehouse", ["--version"], { version: true });
  run("treehouse-status", "treehouse", ["status"]);
  run("no-mistakes-version", "no-mistakes", ["--version"], { version: true });
  run("no-mistakes-status", "no-mistakes", ["status"]);
  run("pi-version", "pi", ["--version"], { version: true });
  run("chrome-devtools-axi-version", "chrome-devtools-axi", ["--version"], { version: true });
  run("chrome-devtools-axi-help", "chrome-devtools-axi", ["--help"]);
  run("gh-axi-version", "gh-axi", ["--version"], { version: true });
  run("gh-axi-help", "gh-axi", ["--help"]);
  run("lavish-axi-version", "lavish-axi", ["--version"], { version: true });
  run("lavish-axi-help", "lavish-axi", ["--help"]);
  run("quota-axi-version", "quota-axi", ["--version"], { version: true });
  run("quota-axi-help", "quota-axi", ["--help"]);
  run("tasks-axi-version", "tasks-axi", ["--version"], { version: true });
  run("tasks-axi-help", "tasks-axi", ["--help"]);
} finally {
  process.chdir(originalCwd);
  fs.rmSync(work, { recursive: true, force: true });
}
