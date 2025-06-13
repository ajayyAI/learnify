# syntax=docker/dockerfile:1

ARG NODE_VERSION=22.12.0
ARG PNPM_VERSION=10.12.1

###############################################################################
# ─── Base stage with pnpm ───────────────────────────────────────────────────
###############################################################################
FROM node:${NODE_VERSION}-alpine AS base

# Install pnpm directly via npm to avoid corepack issues
RUN npm install -g pnpm@${PNPM_VERSION}

# Add security updates and minimal required packages
RUN apk add --no-cache \
    dumb-init \
    && rm -rf /var/cache/apk/*

###############################################################################
# ─── Dependencies stage ─────────────────────────────────────────────────────
###############################################################################
FROM base AS deps

WORKDIR /app

# Copy package files and set proper ownership
COPY package.json pnpm-lock.yaml ./

# Create node user and set proper permissions
RUN chown -R node:node /app

# Switch to node user for security
USER node

# Install dependencies with cache mount
RUN --mount=type=cache,target=/home/node/.cache/pnpm,uid=1000,gid=1000 \
    pnpm install --frozen-lockfile --prefer-offline

###############################################################################
# ─── Builder stage ──────────────────────────────────────────────────────────
###############################################################################
FROM base AS builder

WORKDIR /app

# Copy dependencies from deps stage and set proper ownership
COPY --from=deps --chown=node:node /app/node_modules ./node_modules

# Copy source code and configuration files
COPY --chown=node:node . .

# Ensure proper permissions
RUN chown -R node:node /app

# Switch to node user
USER node

# Generate Prisma client and build NestJS application
RUN pnpm prisma:generate && \
    pnpm run build

# Prune dev dependencies and keep only production ones
RUN --mount=type=cache,target=/home/node/.cache/pnpm,uid=1000,gid=1000 \
    pnpm prune --prod --config.ignore-scripts=true

###############################################################################
# ─── Runtime stage ──────────────────────────────────────────────────────────
###############################################################################
FROM node:${NODE_VERSION}-alpine AS runtime

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init && \
    rm -rf /var/cache/apk/*

# Create app user for security
RUN addgroup -g 1001 -S nestjs && \
    adduser -S nestjs -u 1001 -G nestjs

WORKDIR /app

# Set production environment
ENV NODE_ENV=production \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false

# Copy built application and dependencies
COPY --from=builder --chown=nestjs:nestjs /app/dist ./dist
COPY --from=builder --chown=nestjs:nestjs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nestjs /app/package.json ./package.json

# Copy public assets if they exist (for static files served by NestJS)
COPY --from=builder --chown=nestjs:nestjs /app/public ./public

# Switch to non-root user
USER nestjs

# Health check using the dedicated /api/v1/health endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD node -e "const http=require('http');const options={hostname:'localhost',port:process.env.PORT||3001,path:'/api/v1/health',timeout:5000};const req=http.request(options,res=>{process.exit(res.statusCode===200?0:1)});req.on('error',()=>process.exit(1));req.end();" || exit 1

# Expose port
EXPOSE 3001

# Use dumb-init for proper signal handling in containers
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]