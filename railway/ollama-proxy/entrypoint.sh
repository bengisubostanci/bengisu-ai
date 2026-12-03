#!/bin/sh
set -e

: "${OLLAMA_PROXY_PASSWORD:?OLLAMA_PROXY_PASSWORD must be set}"

OLLAMA_PROXY_PASSWORD_HASH=$(caddy hash-password --plaintext "$OLLAMA_PROXY_PASSWORD")
export OLLAMA_PROXY_PASSWORD_HASH

exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
