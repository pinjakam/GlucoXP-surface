FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY nginx.conf /etc/nginx/nginx.conf

# Rahti runs the container as an arbitrary UID in group 0.
USER root
RUN chgrp -R 0 /etc/nginx /var/cache/nginx /var/log/nginx /tmp && \
    chmod -R g=u /etc/nginx /var/cache/nginx /var/log/nginx /tmp
USER nginx

EXPOSE 8080

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1
