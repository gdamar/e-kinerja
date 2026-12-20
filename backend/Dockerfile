# Stage 1: Builder
FROM node:alpine AS builder
WORKDIR /app

RUN apk add --no-cache openssl

COPY package.json package-lock.json* ./
COPY eslint.config.mjs ./
RUN npm ci

COPY tsconfig*.json nest-cli.json ./
COPY prisma ./prisma
COPY database/migrations/supabase-data-backup.sql ./database/migrations/supabase-data-backup.sql
COPY spec ./spec
COPY src ./src

RUN npx prisma generate
RUN npm run build

# Keep Prisma CLI and migrations available in this one-shot Compose image.
FROM builder AS db-migrate
CMD ["npx", "prisma", "migrate", "deploy"]

# The application runtime only needs production dependencies.
FROM builder AS production-deps
RUN npm prune --omit=dev && npm cache clean --force

# Stage 2: Production runtime
FROM node:alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=production-deps --chown=appuser:appgroup /app/package.json ./package.json
COPY --from=production-deps --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=production-deps --chown=appuser:appgroup /app/dist ./dist
USER appuser

EXPOSE 3000
CMD ["node", "dist/src/main.js"]
