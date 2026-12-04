# Git Wrapped: production image (Next.js standalone output, ~150 MB).
# Build:  docker build -t git-wrapped .
# Run:    docker run -p 3000:3000 --env-file .env git-wrapped
# Or use deploy/docker-compose.yml, which also runs Postgres, Redis and Caddy.

# 1. Install dependencies (cached until package*.json changes)
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Baked into static pages (canonical URLs, Open Graph images), so it is needed at build time.
ARG SITE_URL=https://gitwrapped.site
ENV SITE_URL=$SITE_URL NEXT_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3. Run: only the traced server files, static assets and public/
FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
