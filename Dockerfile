# Rolly API (map server/). Draait op Node 22 met ingebouwde SQLite.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server ./server
ENV PORT=8787 DB_FILE=/data/rolly.db
VOLUME /data
EXPOSE 8787
USER node
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
