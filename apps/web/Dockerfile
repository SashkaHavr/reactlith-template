FROM ghcr.io/voidzero-dev/vite-plus:1.10.0 AS base
WORKDIR /app

FROM base AS prepare
COPY --chown=vp:vp . .
RUN vp add -g turbo@$(node -p "require('./package.json').devDependencies.turbo")
RUN turbo prune @reactlith-template/web --docker

FROM base AS build
COPY --from=prepare --chown=vp:vp /app/out/json/ .
RUN vp install --frozen-lockfile
COPY --from=prepare --chown=vp:vp /app/out/full/ .
RUN vpr intl#build
RUN vpr web#build

FROM node:26.15.1-slim
WORKDIR /app

HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --start-interval=1s \
  CMD [ "node", "-e", "fetch('http://localhost:3000/health').then(response => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))" ]

ENV NODE_ENV=production

COPY --from=build /app/apps/web/dist ./apps/web

USER node
EXPOSE 3000
WORKDIR /app/apps/web
CMD [ "node", "./server/index.mjs" ]
