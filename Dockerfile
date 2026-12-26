FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src/ ./src/
COPY bin/ ./bin/

ENV NODE_ENV=production

ENTRYPOINT ["node", "bin/cli.js"]
