FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/src ./src
RUN mkdir -p /data && chown node:node /data

ENV PORT=4000
ENV SQLITE_DB_PATH=/data/scrollless.db
EXPOSE 4000
USER node

CMD ["npm", "start"]
