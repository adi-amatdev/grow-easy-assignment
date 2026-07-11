FROM node:22-alpine AS base

# Frontend build
FROM base AS frontend-deps
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

FROM base AS frontend-build
WORKDIR /app
ARG NEXT_PUBLIC_API_URL=http://localhost:8787
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY frontend/ ./
COPY --from=frontend-deps /app/node_modules ./node_modules
RUN npm run build

# Production
FROM node:22-alpine AS runner
WORKDIR /app

COPY --from=frontend-build /app/.next/standalone ./
COPY --from=frontend-build /app/.next/static ./.next/static
COPY --from=frontend-build /app/public ./public

EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
