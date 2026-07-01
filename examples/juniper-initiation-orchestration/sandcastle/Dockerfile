# Sandbox image for orchestrating agents against the juniper-initiation plugin repo.
#
# It is sandcastle's standard Node/Claude base PLUS the runtime the
# juniper-initiation skill shells out to:
#   - python3 + python-pptx, matplotlib, numpy, pyyaml   (transforms/render_deck)
#   - poppler-utils (pdftotext)                          (parse_docs lexical index)
#   - libreoffice (soffice)                              (PPTX -> PDF export)
#   - fonts-crosextra-carlito                            (Calibri-metric font for the
#                                                         Juniper theme; without it
#                                                         matplotlib logs "Font family
#                                                         'Calibri' not found" and charts
#                                                         fall back to a wrong face)
#
# Build it with sandcastle (from the juniper repo root, once this file is at
# .sandcastle/Dockerfile):
#   npx @ai-hero/sandcastle docker build-image --image-name juniper-initiation:sandcastle

FROM node:22-bookworm

# System dependencies: sandcastle's base (git/curl/jq) + the skill's runtime.
RUN apt-get update && apt-get install -y \
  git \
  curl \
  jq \
  python3 \
  python3-pip \
  poppler-utils \
  libreoffice \
  fonts-crosextra-carlito \
  && rm -rf /var/lib/apt/lists/*

# Python packages the skill imports. Debian's Python is externally managed
# (PEP 668); --break-system-packages is safe here because the container is
# disposable and single-purpose.
RUN python3 -m pip install --no-cache-dir --break-system-packages \
  "python-pptx==1.0.2" \
  "matplotlib>=3.8,<4" \
  "numpy>=2,<3" \
  "pyyaml>=6,<7"

# Install GitHub CLI (used by any issue/PR-driven agent workflow).
RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
  | dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
  | tee /etc/apt/sources.list.d/github-cli.list > /dev/null \
  && apt-get update && apt-get install -y gh \
  && rm -rf /var/lib/apt/lists/*

# Build-args for UID/GID alignment: `sandcastle docker build-image` defaults
# these to the host user's UID/GID so image-built files and bind-mounted files
# share an owner without a runtime chown.
ARG AGENT_UID=1000
ARG AGENT_GID=1000

# Rename the base image's "node" user to "agent" and align UID/GID.
RUN groupmod -o -g $AGENT_GID node && usermod -o -u $AGENT_UID -g $AGENT_GID -d /home/agent -m -l agent node
USER ${AGENT_UID}:${AGENT_GID}

# Install Claude Code CLI.
RUN curl -fsSL https://claude.ai/install.sh | bash

# Add Claude to PATH.
ENV PATH="/home/agent/.local/bin:$PATH"

WORKDIR /home/agent

# Sandcastle bind-mounts the git worktree at /home/agent/workspace and sets it
# as the working directory at container start.
ENTRYPOINT ["sleep", "infinity"]
