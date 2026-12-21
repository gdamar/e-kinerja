FROM node:alpine AS builder
WORKDIR /app/client

COPY package.json package-lock.json ./

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_API_BASE_URL=/v1

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY . ./
RUN npm run build \
    && find dist -type f -name '*.map' -delete \
    && mkdir -p /runtime/etc /runtime/data/caddy /runtime/config/caddy /runtime/tmp \
    && touch /runtime/data/caddy/.keep /runtime/config/caddy/.keep \
    && chmod 1777 /runtime/tmp \
    && printf 'caddyapp:x:10001:10001:Caddy:/nonexistent:/sbin/nologin\n' > /runtime/etc/passwd \
    && printf 'caddyapp:x:10001:\n' > /runtime/etc/group

FROM caddy:2-alpine AS caddy-runtime

FROM scratch

ENV XDG_CONFIG_HOME=/config \
    XDG_DATA_HOME=/data

COPY --from=caddy-runtime /usr/bin/caddy /usr/bin/caddy
COPY --from=caddy-runtime /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=caddy-runtime /etc/mime.types /etc/mime.types
COPY --from=caddy-runtime /etc/caddy /etc/caddy
COPY --from=builder /runtime/etc/passwd /etc/passwd
COPY --from=builder /runtime/etc/group /etc/group
COPY --from=builder --chown=10001:10001 /runtime/data /data
COPY --from=builder --chown=10001:10001 /runtime/config /config
COPY --from=builder /runtime/tmp /tmp
COPY --from=builder --chown=10001:10001 /app/client/dist /app/client/dist

USER 10001:10001

EXPOSE 80 443

ENTRYPOINT ["/usr/bin/caddy"]
CMD ["run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
