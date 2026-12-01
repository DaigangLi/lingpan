FROM docker.1ms.run/library/node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/ ./packages/
COPY apps/lingpan-web/ ./apps/lingpan-web/

RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @lingpan/web build

FROM docker.1ms.run/library/node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/apps/lingpan-web/public ./public
COPY --from=builder /app/apps/lingpan-web/.next/standalone ./
COPY --from=builder /app/apps/lingpan-web/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
