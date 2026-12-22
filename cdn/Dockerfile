# File server for the icons and drawings. Build it from the root of the repository:
# docker build -f cdn/Dockerfile .
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY cdn/nginx.conf /etc/nginx/conf.d/default.conf
COPY public/assets /usr/share/nginx/html/assets
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1
