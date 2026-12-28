# ============================================================================
# Voxen Web — multi-stage Dockerfile
# ============================================================================
# Stage `build-front`: instala TODAS as deps (inclui vite/tailwind) e roda
#   `vite build` pra gerar `dist/` com assets. Esta stage é descartada.
# Stage `build-server`: instala APENAS prod deps. Trivy scaneia o store; sem
#   devDeps significa sem CVEs em ferramentas de build.
# Stage `runtime`: bun:1.4.4-alpine; USER non-root; prisma generate + migrate
#   deploy no entrypoint. Inclui `dist/` do `build-front`.
# ============================================================================

FROM node:26.15.1-alpine AS build-front
WORKDIR /app

ARG VOXEN_VERSION
ARG VOXEN_GIT_SHA
ARG VOXEN_BUILT_AT
ARG GIT_SHA
ARG DEPLOY_TIMESTAMP
ENV VOXEN_VERSION=${VOXEN_VERSION:-}
ENV VOXEN_GIT_SHA=${VOXEN_GIT_SHA:-}
ENV VOXEN_BUILT_AT=${VOXEN_BUILT_AT:-}
ENV STORAGE_LOCAL_PATH=/data/storage
ENV GIT_SHA=${GIT_SHA:-}
ENV DEPLOY_TIMESTAMP=${DEPLOY_TIMESTAMP:-}

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# Workspace skeleton + deps completas (com vite/tailwind/eslint pra buildar)
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/web/package.json apps/web/
COPY packages/shared-types/package.json packages/shared-types/
RUN pnpm install --frozen-lockfile --ignore-scripts

# Código do app (server + cliente)
COPY apps/web ./apps/web
COPY packages ./packages

# Build do front → apps/web/dist
RUN cd apps/web && pnpm exec vite build

FROM node:26.15.1-alpine AS build-server
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/web/package.json apps/web/
COPY packages/shared-types/package.json packages/shared-types/
RUN pnpm install --frozen-lockfile --prod --ignore-scripts && \
    find node_modules/.pnpm -maxdepth 1 -type d \
      \( -name '@esbuild+*' -o -name 'esbuild@*' -o -name 'vite@*' -o -name '@vitejs+*' -o -name '@tailwindcss+*' -o -name 'tailwindcss@*' \) \
      -exec rm -rf {} +

# Server source + prisma
COPY prisma ./prisma
COPY apps/web ./apps/web
COPY packages ./packages

FROM node:26.15.1-alpine AS node-runtime

FROM oven/bun:1.4.4-alpine AS runtime
WORKDIR /app

# Build args injetados pelo CI/Compose pra mostrar versão no /api/version e
# no footer da UI. Compose passa via build.args (ver docker-compose.yml).
# Em CI release, o release.yml extrai do nome da tag (`v1.2.3` → 1.2.3) e
# injeta. Em local dev sem build.args, fallback usa version do package.json.
ARG VOXEN_VERSION
ARG VOXEN_GIT_SHA
ARG VOXEN_BUILT_AT
ENV VOXEN_VERSION=${VOXEN_VERSION:-}
ENV VOXEN_GIT_SHA=${VOXEN_GIT_SHA:-}
ENV VOXEN_BUILT_AT=${VOXEN_BUILT_AT:-}

# Pin the Node.js binary used by the Prisma CLI.
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node

# Keep the runtime patched even when the Bun base is unchanged. The BusyBox
# security floor also invalidates old cached upgrade layers on CI runners.
RUN apk upgrade --no-cache && \
    apk add --no-cache 'busybox>=1.37.0-r35' wget && \
    addgroup -S voxen && adduser -S -G voxen -u 1001 voxen && \
    mkdir -p /data/storage && \
    chown -R voxen:voxen /data/storage

COPY --from=build-server --chown=voxen:voxen /app/node_modules ./node_modules
COPY --from=build-server --chown=voxen:voxen /app/apps/web ./apps/web
COPY --from=build-server --chown=voxen:voxen /app/packages ./packages
COPY --from=build-server --chown=voxen:voxen /app/prisma ./prisma
# Assets do front (dist/) vêm do build-front
COPY --from=build-front --chown=voxen:voxen /app/apps/web/dist ./apps/web/dist
# Changelog manifesto (página Novidades) — gerado pelo pipeline version-dev.
COPY --chown=voxen:voxen releases.json ./releases.json
COPY --chown=voxen:voxen apps/web/entrypoint.sh /entrypoint.sh
COPY --chown=voxen:voxen scripts/prisma-migrate-deploy.sh /prisma-migrate-deploy.sh
RUN chmod +x /entrypoint.sh /prisma-migrate-deploy.sh
# Use the lockfile's Prisma CLI and prefetch engines for this runtime platform.
RUN ln -s /app/apps/web/node_modules/prisma/build/index.js /usr/local/bin/prisma

USER voxen
RUN prisma --version
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD wget -qO- http://localhost:3000/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
CMD ["bun", "apps/web/src/index.ts"]
