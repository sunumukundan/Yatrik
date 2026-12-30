#!/usr/bin/env bash
# One-shot deployment of the Yatrik backend (Postgres + 5 services + gateway + Caddy)
# onto a Lightsail Ubuntu instance.
#
# On the instance, from the repository root:
#   bash deploy/lightsail/bootstrap.sh
#
# Requirements: Ubuntu 22.04/24.04, ~8GB RAM recommended (4GB + swap works, slowly),
# Lightsail firewall open on 22, 80 and 443, and a git checkout of this repository.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$REPO_DIR"

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  SUDO="sudo"
else
  SUDO=""
fi

echo "==> Repository: $REPO_DIR"

# ------------------------------------------------------------
# 1. Docker + compose plugin
# ------------------------------------------------------------
if ! command -v docker >/dev/null 2>&1; then
  echo "==> Installing Docker (get.docker.com)..."
  curl -fsSL https://get.docker.com | $SUDO sh
  # Add the invoking user to the docker group for future shells.
  $SUDO usermod -aG docker "${SUDO_USER:-$USER}" 2>/dev/null || true
fi
$SUDO systemctl enable --now docker >/dev/null 2>&1 || true

if $SUDO docker compose version >/dev/null 2>&1; then
  COMPOSE="$SUDO docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="$SUDO docker-compose"
else
  echo "ERROR: docker compose is not installed." >&2
  exit 1
fi
echo "==> Using: $COMPOSE"

# ------------------------------------------------------------
# 2. Swap (the stack needs roughly 4-6GB of resident memory)
# ------------------------------------------------------------
MEM_KB="$(awk '/MemTotal/ {print $2}' /proc/meminfo)"
if [ "${MEM_KB:-0}" -lt 6000000 ] && ! $SUDO swapon --show | grep -q .; then
  echo "==> Adding 4G swap file"
  $SUDO fallocate -l 4G /swapfile 2>/dev/null || \
    $SUDO dd if=/dev/zero of=/swapfile bs=1M count=4096 status=none
  $SUDO chmod 600 /swapfile
  $SUDO mkswap /swapfile >/dev/null
  $SUDO swapon /swapfile
  grep -q '/swapfile' /etc/fstab || \
    echo '/swapfile none swap sw 0 0' | $SUDO tee -a /etc/fstab >/dev/null
fi

# ------------------------------------------------------------
# 3. Host firewall (if ufw is active)
# ------------------------------------------------------------
if command -v ufw >/dev/null 2>&1 && $SUDO ufw status 2>/dev/null | grep -q "Status: active"; then
  $SUDO ufw allow 80/tcp >/dev/null
  $SUDO ufw allow 443/tcp >/dev/null
  $SUDO ufw allow 443/udp >/dev/null
fi

# ------------------------------------------------------------
# 4. .env.prod with generated secrets
# ------------------------------------------------------------
ENV_FILE="$REPO_DIR/.env.prod"
if [ ! -f "$ENV_FILE" ]; then
  echo "==> Creating .env.prod from deploy/lightsail/yatrik.env.example"
  cp deploy/lightsail/yatrik.env.example "$ENV_FILE"
  chmod 600 "$ENV_FILE"

  replace_secret() {
    local key="$1" bytes="$2" value
    value="$(openssl rand -hex "$bytes")"
    sed -i "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
  }
  for key in IDENTITY_DB_PASSWORD FLEET_DB_PASSWORD TRIP_DB_PASSWORD LEDGER_DB_PASSWORD SUPER_ADMIN_PASSWORD; do
    replace_secret "$key" 16
  done
  replace_secret JWT_SECRET 32
fi

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

# ------------------------------------------------------------
# 5. Public HTTPS hostname (Caddy gets a Let's Encrypt cert for it)
# ------------------------------------------------------------
if [ -z "${API_DOMAIN:-}" ] || [ "${API_DOMAIN}" = "CHANGE_ME" ]; then
  echo "==> Determining public IP to build an HTTPS hostname"
  IMDS_TOKEN="$(curl -fsS -X PUT http://169.254.169.254/latest/api/token \
      -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' 2>/dev/null || true)"
  PUBLIC_IP=""
  if [ -n "$IMDS_TOKEN" ]; then
    PUBLIC_IP="$(curl -fsS -H "X-aws-ec2-metadata-token: ${IMDS_TOKEN}" \
        http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)"
  fi
  if [ -z "$PUBLIC_IP" ]; then
    PUBLIC_IP="$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')"
  fi
  if [[ ! "$PUBLIC_IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "ERROR: could not determine the public IP. Set API_DOMAIN in .env.prod and re-run." >&2
    exit 1
  fi
  API_DOMAIN="api.${PUBLIC_IP//./-}.sslip.io"
  sed -i "s|^API_DOMAIN=.*|API_DOMAIN=${API_DOMAIN}|" "$ENV_FILE"
  echo "==> API_DOMAIN=${API_DOMAIN}"
fi

# ------------------------------------------------------------
# 6. Backend stack (frontend is hosted on Amplify, so it is not started)
# ------------------------------------------------------------
echo "==> Building and starting backend services (first build may take 15-30+ minutes)"
$COMPOSE -f docker-compose.prod.yml --env-file "$ENV_FILE" up -d --build \
  identity-db fleet-db trip-db ledger-db \
  identity-service gateway fleet-service trip-service ledger-service reporting-service

# ------------------------------------------------------------
# 7. Caddy HTTPS reverse proxy on 80/443 -> gateway:8080
# ------------------------------------------------------------
echo "==> Starting Caddy for https://${API_DOMAIN}"
$COMPOSE -f deploy/lightsail/docker-compose.caddy.yml --env-file "$ENV_FILE" up -d

echo
echo "=========================================================="
echo "Backend deployed."
echo "  API URL:   https://${API_DOMAIN}"
echo "  Health:    curl -fsS https://${API_DOMAIN}/actuator/health"
echo
echo "Next:"
echo "  1. Set Amplify env var VITE_API_BASE_URL=https://${API_DOMAIN} and redeploy."
echo "  2. Make sure Lightsail firewall allows 80 and 443 (Networking tab)."
echo "  3. Add https://yatrik.amplify.app to the Turnstile widget domain list."
echo "=========================================================="
