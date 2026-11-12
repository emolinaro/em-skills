# syntax=docker/dockerfile:1@sha256:4edf897a3ffa55b89f906fc8cc78afdb3f1834cc9c7083565e611a8a7d5fe99e
#
# Behavioural proof image for the em-skills repository.
#
# This image is intentionally separate from the user install path. It carries
# the agent runtime and every mechanism owner a skill can name, so a probe can
# exercise the mechanism instead of only reading prose about it.
#
# Build from the proof/ directory so the build context stays small:
#   docker build -f proof/Dockerfile proof
#
# The harness passes every version below as a build argument from
# proof/versions.json. The defaults here keep a manual build reproducible.

ARG BASE_IMAGE=node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54
FROM ${BASE_IMAGE}

ARG PI_VERSION=0.85.1
ARG TREEHOUSE_VERSION=3.1.7
ARG NO_MISTAKES_VERSION=1.84.0
ARG CHROME_DEVTOOLS_AXI_VERSION=0.1.46
ARG GH_AXI_VERSION=0.1.45
ARG LAVISH_AXI_VERSION=0.1.96
ARG QUOTA_AXI_VERSION=0.1.69
ARG TASKS_AXI_VERSION=0.2.6

# OS packages are installed as root during the image build. No step uses sudo,
# and all agent tooling is installed later as the unprivileged prover user.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates \
    coreutils \
    curl \
    git \
  && rm -rf /var/lib/apt/lists/*

# Create an unprivileged install user whose home is outside the conventional
# personal-home prefixes. The repository lint rejects absolute personal paths in
# tracked files, and container paths like /home/<name> look like one.
RUN useradd --create-home --home-dir /opt/prover --uid 1001 --shell /bin/bash prover

USER prover
ENV HOME=/opt/prover
ENV PATH=/opt/prover/.local/bin:/usr/local/bin:/usr/bin:/bin
WORKDIR /opt/prover

# pi documents a global npm install with --ignore-scripts. Install into the
# user-owned prefix so nothing needs root and every binary lands in PATH.
RUN npm config set prefix /opt/prover/.local \
  && npm install -g --ignore-scripts --no-fund --no-audit \
    "@earendil-works/pi-coding-agent@${PI_VERSION}"

# The axi tools document a plain global npm install. Run that path without the
# pi-specific --ignore-scripts flag so each package's own published lifecycle is
# the one the image uses.
RUN npm install -g --no-fund --no-audit \
    "chrome-devtools-axi@${CHROME_DEVTOOLS_AXI_VERSION}" \
    "gh-axi@${GH_AXI_VERSION}" \
    "lavish-axi@${LAVISH_AXI_VERSION}" \
    "quota-axi@${QUOTA_AXI_VERSION}" \
    "tasks-axi@${TASKS_AXI_VERSION}"

# treehouse and no-mistakes publish signed release archives and install with a
# curl | sh script that selects the latest tag. Pin the exact release tag and
# use the same release asset layout the documented installer uses.
RUN set -eux; \
  arch="$(dpkg --print-architecture)"; \
  case "$arch" in \
    amd64) asset_arch=amd64 ;; \
    arm64) asset_arch=arm64 ;; \
    *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
  esac; \
  tmp="$(mktemp -d)"; \
  trap 'rm -rf "$tmp"' EXIT; \
  curl -fsSL "https://github.com/kunchenguid/treehouse/releases/download/v${TREEHOUSE_VERSION}/treehouse-v${TREEHOUSE_VERSION}-linux-${asset_arch}.tar.gz" -o "$tmp/treehouse.tar.gz"; \
  tar xzf "$tmp/treehouse.tar.gz" -C "$tmp"; \
  install -m 0755 "$tmp/treehouse" /opt/prover/.local/bin/treehouse; \
  curl -fsSL "https://github.com/kunchenguid/no-mistakes/releases/download/v${NO_MISTAKES_VERSION}/no-mistakes-v${NO_MISTAKES_VERSION}-linux-${asset_arch}.tar.gz" -o "$tmp/no-mistakes.tar.gz"; \
  tar xzf "$tmp/no-mistakes.tar.gz" -C "$tmp"; \
  install -m 0755 "$tmp/no-mistakes" /opt/prover/.local/bin/no-mistakes

COPY --chown=prover:prover container/check-mechanisms.sh /opt/proof/check-mechanisms.sh
RUN chmod 0755 /opt/proof/check-mechanisms.sh
COPY --chown=prover:prover fixture /opt/proof/fixture

WORKDIR /workspace
ENTRYPOINT []
CMD ["/bin/bash"]
