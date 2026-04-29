FROM nginx:1.27-alpine
ARG NGINX_CONF=default.dev.conf
COPY conf.d/${NGINX_CONF} /etc/nginx/conf.d/default.conf