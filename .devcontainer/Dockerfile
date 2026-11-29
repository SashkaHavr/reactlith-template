FROM ghcr.io/voidzero-dev/vite-plus:1.7.0 AS build-extensions

COPY --chown=vp:vp .devcontainer/proxy-links /app
WORKDIR /app
RUN vpx @vscode/vsce@3 package --no-dependencies --out /app/proxy-links.vsix

FROM ghcr.io/voidzero-dev/vite-plus:1.7.0

COPY --from=build-extensions /app/proxy-links.vsix /extensions/proxy-links/

ENV pnpm_config_store_dir=/home/vp/.local/share/pnpm/store

RUN curl -fsSL https://maple.dev/cli/install | sh

WORKDIR /home/vp/reactlith-template
COPY --chown=vp:vp package.json ./
RUN vp env install

RUN vp add -g @opencode/cli@2
RUN vp add -g @railway/cli@5

RUN vp add -g agent-browser
