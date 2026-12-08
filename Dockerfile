# Stage 1: Build client & server
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm --prefix client install && npm --prefix server install

COPY client ./client
COPY server ./server

RUN npm --prefix client run build && npm --prefix server run build

# Stage 2: Production runtime
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/server/package.json ./server/package.json
RUN npm --prefix server install --omit=dev

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3001
CMD ["node", "server/dist/index.js"]
