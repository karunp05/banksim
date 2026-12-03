# syntax=docker/dockerfile:1
# BankSim – multi-stage image (Node 24 LTS, Debian slim for glibc-compatible better-sqlite3 binaries)

ARG NODE_VERSION=24

# ---------------------------------------------------------------- base
FROM node:${NODE_VERSION}-slim AS base
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false

# ---------------------------------------------------------------- build tools for native modules
FROM base AS toolchain
# Fallback toolchain in case a prebuilt better-sqlite3 binary is unavailable for this platform.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------- build: full deps, generate client, compile
FROM toolchain AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src
# prisma.config.ts reads DATABASE_URL; generation does not connect, any valid value works.
RUN DATABASE_URL=file:/tmp/build.db npx prisma generate \
 && npm run build

# ---------------------------------------------------------------- prod-deps: runtime dependencies only
FROM toolchain AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---------------------------------------------------------------- runtime
FROM base AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_URL=file:/app/data/banksim.db

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh

RUN mkdir -p /app/data \
 && chown -R node:node /app/data \
 && chmod +x ./scripts/docker-entrypoint.sh

USER node
EXPOSE 3000
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./scripts/docker-entrypoint.sh"]
CMD ["node", "dist/server.js"]
