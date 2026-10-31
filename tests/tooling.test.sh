#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git -C "$(dirname "${BASH_SOURCE[0]}")/.." rev-parse --show-toplevel)"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

"$repo_root/scripts/lint-skills"

lint_fixture="$scratch/lint-fixture"
mkdir -p "$lint_fixture"
cp -R "$repo_root"/. "$lint_fixture"/
printf '\n[missing reference](references/missing.md)\n' >>"$lint_fixture/skills/qa/SKILL.md"
if "$lint_fixture/scripts/lint-skills" >"$scratch/lint-failure.txt" 2>&1; then
  echo 'lint accepted a dangling skill reference' >&2
  exit 1
fi
if ! grep -q 'dangling reference' "$scratch/lint-failure.txt"; then
  echo 'lint failed without identifying the dangling reference' >&2
  exit 1
fi

checklist="$scratch/discovery.md"
"$repo_root/scripts/test-discovery" >"$checklist"

skill_count=0
for skill_dir in "$repo_root"/skills/*; do
  [[ -d "$skill_dir" ]] || continue
  skill_name="$(basename "$skill_dir")"
  if ! grep -Fq "skills/$skill_name" "$checklist"; then
    echo "missing discovery checklist entry for $skill_name" >&2
    exit 1
  fi
  skill_count=$((skill_count + 1))
done

test_home="$scratch/home"
mkdir -p "$test_home/.pi/agent/skills/unrelated-skill"
printf '%s\n' 'keep me' >"$test_home/.pi/agent/skills/unrelated-skill/marker"

HOME="$test_home" "$repo_root/install/pi"
HOME="$test_home" "$repo_root/install/pi"
HOME="$test_home" "$repo_root/install/pi" --check

installed_count=0
for target in "$test_home"/.pi/agent/skills/*; do
  [[ -L "$target" ]] || continue
  installed_count=$((installed_count + 1))
done

if [[ "$installed_count" -ne "$skill_count" ]]; then
  echo "expected $skill_count installed links, found $installed_count" >&2
  exit 1
fi

if [[ "$(<"$test_home/.pi/agent/skills/unrelated-skill/marker")" != 'keep me' ]]; then
  echo 'installer changed an unrelated skill' >&2
  exit 1
fi

HOME="$test_home" "$repo_root/install/pi" --uninstall

if [[ ! -f "$test_home/.pi/agent/skills/unrelated-skill/marker" ]]; then
  echo 'uninstaller removed an unrelated skill' >&2
  exit 1
fi

for skill_dir in "$repo_root"/skills/*; do
  [[ -d "$skill_dir" ]] || continue
  skill_name="$(basename "$skill_dir")"
  if [[ -e "$test_home/.pi/agent/skills/$skill_name" || -L "$test_home/.pi/agent/skills/$skill_name" ]]; then
    echo "uninstaller left $skill_name installed" >&2
    exit 1
  fi
done

echo "tooling tests passed for $skill_count skills"
