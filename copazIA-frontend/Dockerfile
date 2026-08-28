FROM node:22-alpine AS base
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npx nuxt prepare

FROM base AS development
EXPOSE 3000
CMD ["npm", "run", "dev"]

FROM base AS build
ENV NODE_ENV=production
RUN npm run generate

FROM nginx:1.27-alpine AS production
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /usr/src/app/.output/public /usr/share/nginx/html
ENV API_UPSTREAM=http://copazia-backend:3001
ENV COMERCIAL_API_UPSTREAM=http://copazia-comercial:3002
ENV NGINX_ENVSUBST_FILTER=API_UPSTREAM|COMERCIAL_API_UPSTREAM
EXPOSE 80
