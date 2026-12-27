FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
# Owned by node, because the files may be readable only by their owner on the host
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node src ./src
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]

# Used only by docker-compose.rebuild.yml
FROM api AS db-reset
COPY --chown=node:node database ./database
# Makes every build a new image, so that every rebuild gets a new container
USER root
RUN date +%s%N > /app/build-stamp
USER node
CMD ["node", "src/scripts/reset-db.js"]
