# --- Base node image ---
FROM node:18-alpine AS base
WORKDIR /app

# --- Dependency installation ---
FROM base AS dependencies
COPY package*.json ./
RUN npm install

# --- Build NestJS app ---
FROM base AS builder
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build
# Prune dev dependencies for production
RUN npm prune --production

# --- Production runner ---
FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/main"]
