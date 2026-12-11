FROM node:24-alpine AS build
WORKDIR /app
# Copy the dependency manifests first so Docker can cache the install step
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Optional absolute API URL; empty = same origin (nginx proxies /api)
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
