FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src/ ./src/
COPY scripts/ ./scripts/
COPY assets/ ./assets/

FROM base AS test
RUN npm test

FROM test AS builder
RUN npm run build
CMD ["npm", "run", "package"]
