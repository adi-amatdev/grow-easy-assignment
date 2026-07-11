FROM node:18-alpine AS base

# Backend build
FROM base AS backend-deps
WORKDIR /app
COPY backend/package.json backend/pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

FROM base AS backend-build
WORKDIR /app
COPY backend/ ./
COPY --from=backend-deps /app/node_modules ./node_modules
RUN pnpm run build 2>/dev/null || true

# Frontend build
FROM base AS frontend-deps
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

FROM base AS frontend-build
WORKDIR /app
COPY frontend/ ./
COPY --from=frontend-deps /app/node_modules ./node_modules
RUN npm run build

# Production
FROM node:18-alpine AS runner
WORKDIR /app

COPY --from=frontend-build /app/.next/standalone ./
COPY --from=frontend-build /app/.next/static ./.next/static
COPY --from=frontend-build /app/public ./public

EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
