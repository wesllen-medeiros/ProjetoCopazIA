FROM node:22-alpine AS base
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .

FROM base AS development
EXPOSE 3001
CMD ["npm", "run", "start:dev"]

FROM base AS build
RUN npm run build

FROM node:22-alpine AS production
WORKDIR /usr/src/app
COPY --from=build /usr/src/app/package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /usr/src/app/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main"]
