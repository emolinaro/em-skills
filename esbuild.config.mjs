import fs from "node:fs";
import { build } from "esbuild";

const requireBanner = "import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);";
// The tool bundles embed the ISC-licensed yaml package, whose notice must stay
// attached to every copy. Read it from the installed package rather than
// hand-copying, so the banner cannot drift from the authoritative text.
const yamlLicense = fs.readFileSync("node_modules/yaml/LICENSE", "utf8").trim();
const yamlLicenseComment = `/*\n${yamlLicense}\n*/\n`;
const toolBanner = `#!/usr/bin/env node\n${yamlLicenseComment}${requireBanner}`;

await build({
  entryPoints: ["tools/lint-skills.ts", "tools/test-discovery.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  outdir: "dist",
  outbase: "tools",
  banner: { js: toolBanner },
  logLevel: "info",
});
await build({
  entryPoints: ["tests/tooling.test.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  outfile: "dist/tests/tooling.test.js",
  banner: { js: requireBanner },
  logLevel: "info",
});

for (const file of ["dist/lint-skills.js", "dist/test-discovery.js"]) {
  fs.chmodSync(file, 0o755);
}
