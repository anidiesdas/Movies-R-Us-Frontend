# Stufe 1: App bauen
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
ENV HUSKY=0
RUN npm ci
COPY . .
RUN npm run build-only

# Stufe 2: dist/ mit nginx ausliefern
FROM nginx:1.31-alpine
# nginx ersetzt ${BACKEND_URL} beim Start (envsubst aus dem offiziellen Image)
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
ENV BACKEND_URL=http://backend:8080
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
