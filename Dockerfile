FROM node:22-alpine
LABEL io.modelcontextprotocol.server.name="io.github.5himq/pagefetch-mcp"
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src/ ./src/
COPY bin/ ./bin/
ENV NODE_ENV=production
ENTRYPOINT ["node", "bin/cli.js"]
