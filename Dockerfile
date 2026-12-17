# Stufe 1: App bauen
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
ENV HUSKY=0
RUN npm ci
COPY . .
RUN npm run build-only

# Stufe 2: dist/ mit nginx ausliefern
FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
