#!/usr/bin/env bash
# Thin wrapper: run this checkout's installer listing verb.
set -euo pipefail

# The installed skill is a symlink into this checkout, so resolve the real
# path from this script's own location, then hand everything to the
# installer's listing verb.
script_dir=$(cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
repo_root=$(cd -P -- "$script_dir/../../.." && pwd -P)
exec "$repo_root/install/skills" list "$@"
