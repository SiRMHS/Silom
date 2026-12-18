# syntax=docker/dockerfile:1
#
# Monorepo (npm workspaces): apps/web is the Next.js app, packages/core ships TypeScript source that Next
# transpiles itself (transpilePackages in next.config.ts) — no separate package build step.
#
# Content comes from cms-core (SiRMHS/cms-core, sites/rahyad): `next build` prerenders every page from it, so the
# builder must reach the CMS at NEXT_PUBLIC_CMS_API_URL (a build arg; it is also inlined for the browser forms).
#
# apps/web/next.config.ts sets `output: "standalone"` and points `outputFileTracingRoot` at the repo root, so
# the traced app lands in apps/web/.next/standalone/apps/web/server.js.

FROM node:22-alpine AS base
# https://nextjs.org/docs/app/getting-started/deploying#docker (glibc shims for alpine)
RUN apk add --no-cache libc6-compat
WORKDIR /app

# ---- deps: install once, cached as long as the package files don't change
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/core/package.json ./packages/core/package.json
RUN npm ci

# ---- builder
FROM deps AS builder
COPY . .
ARG NEXT_PUBLIC_CMS_API_URL=https://api.rahyad.com
ENV NEXT_PUBLIC_CMS_API_URL=$NEXT_PUBLIC_CMS_API_URL
RUN npm run build

# ---- runner: minimal production image, nothing beyond what was traced
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

WORKDIR /app/apps/web

COPY --from=builder /app/apps/web/.next/standalone /app
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
