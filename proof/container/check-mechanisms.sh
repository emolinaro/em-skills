#!/usr/bin/env bash
# Prove the mechanism owners resolve inside the proof container.
#
# Output is tab separated so the harness can parse it without another runtime:
#   id <TAB> exit-code <TAB> first 300 characters of combined output
#
# Every command runs under a short timeout. HOME is the throwaway probe HOME,
# so no host state is touched and no state survives the container.
set -u

export PATH="${HOME}/.local/bin:${PATH}"
# lavish-axi creates state for help output and phones telemetry home. Both are
# safe inside the throwaway HOME, and telemetry is explicitly disabled.
export LAVISH_AXI_STATE_DIR="${HOME}/.lavish-state"
export LAVISH_AXI_TELEMETRY=0

work="$(mktemp -d)"
trap 'rm -rf "${work}"' EXIT

git init -q "${work}/repo"
cd "${work}/repo"

run() {
  local id="$1"
  shift
  local output code
  output="$(timeout 30 "$@" 2>&1)"
  code=$?
  output="$(printf '%s' "${output}" | tr '\n\t' '  ' | cut -c1-300)"
  printf '%s\t%s\t%s\n' "${id}" "${code}" "${output}"
}

run treehouse-version treehouse --version
run treehouse-status treehouse status
run no-mistakes-version no-mistakes --version
run no-mistakes-status no-mistakes status
run chrome-devtools-axi-help chrome-devtools-axi --help
run gh-axi-help gh-axi --help
run lavish-axi-help lavish-axi --help
run quota-axi-help quota-axi --help
run tasks-axi-help tasks-axi --help
