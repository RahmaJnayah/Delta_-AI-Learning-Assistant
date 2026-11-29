# ---- Stage 1: dependencies ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev        
# reproducible install, skips nodemon (dev dep)
# ---- Stage 2: runtime ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p /app/uploads/documents && chown -R node:node /app
USER node                    
# run unprivileged (security)
EXPOSE 5000
CMD ["node", "server.js"]