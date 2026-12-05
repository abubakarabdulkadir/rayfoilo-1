FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY tsconfig.json ./
COPY src ./src
COPY drizzle ./drizzle
EXPOSE 4000
USER node
# Migrations run on start.
CMD ["node", "--import", "tsx", "src/index.ts"]
