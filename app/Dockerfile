# syntax=docker/dockerfile:1
###############################################################################
# ─── Build args (override at build-time if needed) ───────────────────────────
###############################################################################
ARG NODE_VERSION=22.12.0
ARG PNPM_VERSION=10.11.1

###############################################################################
# ─── Base image (pnpm + tini / dumb-init) ────────────────────────────────────
###############################################################################
FROM node:${NODE_VERSION}-alpine AS base

# Install pnpm once –– avoids corepack quirks
RUN npm i -g pnpm@${PNPM_VERSION}

# Proper PID-1 signal handling
RUN apk add --no-cache dumb-init

###############################################################################
# ─── Dependencies layer (restored from cache on re-build) ────────────────────
###############################################################################
FROM base AS deps
WORKDIR /app

# Only copy files that affect the dependency graph
COPY package.json pnpm-lock.yaml ./

# Use a cache mount so `docker build` remains fast on CI
RUN --mount=type=cache,target=/root/.cache/pnpm \
    pnpm install --frozen-lockfile --prod=false

###############################################################################
# ─── Builder (Next build → standalone output)─────────────────────────────────
###############################################################################
FROM base AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 

ARG SKIP_ENV_VALIDATIONS=true
ENV SKIP_ENV_VALIDATIONS=$SKIP_ENV_VALIDATIONS

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Compile the application
RUN pnpm run build

# Throw away dev-only packages
RUN --mount=type=cache,target=/root/.cache/pnpm \
    pnpm prune --prod --config.ignore-scripts=true

###############################################################################
# ─── Tiny, non-root runtime layer ────────────────────────────────────────────
###############################################################################
FROM node:${NODE_VERSION}-alpine AS runner

# Again, tini for graceful shutdowns
RUN apk add --no-cache dumb-init \
 && addgroup -S nextjs && adduser -S nextjs -G nextjs

WORKDIR /app

# Reduce attack-surface and noisy npm banners
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    PORT=3000

# Copy only what the stand-alone bundle needs
COPY --from=builder --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nextjs /app/public        ./public
COPY --from=builder --chown=nextjs:nextjs /app/package.json  ./package.json

USER nextjs

# Health check using the dedicated /api/health endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD node -e "const h=require('http');const r=h.request({port:process.env.PORT||3000,path:'/api/health'},res=>process.exit(res.statusCode===200?0:1));r.on('error',()=>process.exit(1)).end()"

EXPOSE 3000
ENTRYPOINT ["dumb-init","--"]
CMD ["node","server.js"]
