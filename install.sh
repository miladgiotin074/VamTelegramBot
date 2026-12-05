#!/usr/bin/env bash
# Hamrah Vam — install and update on Ubuntu/Debian.
# First install and later updates both use:
#   curl -fsSL https://raw.githubusercontent.com/miladgiotin074/VamTelegramBot/main/install.sh | sudo bash
# Change the domain, token, or email:
#   curl -fsSL https://raw.githubusercontent.com/miladgiotin074/VamTelegramBot/main/install.sh | sudo bash -s -- --reconfigure
set -euo pipefail

export LANG=C.UTF-8
export LC_ALL=C.UTF-8
export LANGUAGE=C
export DEBIAN_FRONTEND=noninteractive

REPO_URL="https://github.com/miladgiotin074/VamTelegramBot.git"
APP_DIR="/opt/vam"
CONFIG_DIR="/etc/vam"
CONFIG_FILE="${CONFIG_DIR}/config.env"
WEBROOT="/var/www/certbot"
SERVICE_NAME="vam"
DB_NAME="vam"
DB_USER="vam"
APP_USER="vam"
RECONFIGURE=0

if [[ "${1:-}" == "--reconfigure" ]]; then
  RECONFIGURE=1
fi

log() { printf '\n==> %s\n' "$1"; }
die() { printf 'Error: %s\n' "$1" >&2; exit 1; }

if [[ "${EUID}" -ne 0 ]]; then
  die "Run this script with sudo."
fi

if [[ ! -r /etc/os-release ]]; then
  die "Only Ubuntu and Debian are supported."
fi
# shellcheck disable=SC1091
source /etc/os-release
case "${ID:-}" in
  ubuntu|debian) ;;
  *) die "Unsupported system: ${ID:-unknown}. Ubuntu or Debian is required." ;;
esac

prompt() {
  local __name="$1"
  local __label="$2"
  local __secret="${3:-}"
  local __current="${!__name:-}"
  local __value=""

  if [[ -n "${__current}" && "${RECONFIGURE}" -ne 1 ]]; then
    return 0
  fi
  if [[ ! -r /dev/tty ]]; then
    die "${__name} is not set and no terminal is available."
  fi

  while true; do
    if [[ "${__secret}" == "secret" ]]; then
      read -rs -p "${__label}: " __value </dev/tty || die "Input was interrupted."
      printf '\n' >/dev/tty
    else
      if [[ -n "${__current}" ]]; then
        read -r -p "${__label} [${__current}]: " __value </dev/tty || die "Input was interrupted."
        __value="${__value:-${__current}}"
      else
        read -r -p "${__label}: " __value </dev/tty || die "Input was interrupted."
      fi
    fi
    __value="$(printf '%s' "${__value}" | tr -d '\r')"
    if [[ -n "${__value}" ]]; then
      printf -v "${__name}" '%s' "${__value}"
      return 0
    fi
    printf 'This value cannot be empty.\n' >/dev/tty
  done
}

load_config() {
  DOMAIN=""
  EMAIL=""
  BOT_TOKEN=""
  SUPPORT_CONTACT=""
  DB_PASSWORD=""
  TELEGRAM_WEBHOOK_SECRET=""
  if [[ -f "${CONFIG_FILE}" ]]; then
    # shellcheck disable=SC1090
    source "${CONFIG_FILE}"
  fi
}

validate_settings() {
  [[ "${DOMAIN}" =~ ^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$ ]] \
    || die "Invalid domain. Enter the hostname only, for example app.example.com."
  [[ "${EMAIL}" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] \
    || die "Invalid email address for the SSL certificate."
  [[ "${BOT_TOKEN}" =~ ^[0-9]{6,}:[A-Za-z0-9_-]{20,}$ ]] \
    || die "The bot token does not look like a BotFather token."
  if [[ "${SUPPORT_CONTACT}" != @* ]]; then
    SUPPORT_CONTACT="@${SUPPORT_CONTACT}"
  fi
  [[ "${SUPPORT_CONTACT}" =~ ^@[A-Za-z0-9_]{4,32}$ ]] \
    || die "Support must be a Telegram username, for example @support."
  [[ "${DB_PASSWORD}" =~ ^[A-Za-z0-9]{24,}$ ]] \
    || die "The database password is invalid."
}

check_bot() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://api.telegram.org/bot${BOT_TOKEN}/getMe" || true)"
  [[ "${code}" == "200" ]] || die "Telegram rejected this token. Copy a new one from BotFather."
}

save_config() {
  mkdir -p "${CONFIG_DIR}"
  (
    umask 077
    cat > "${CONFIG_FILE}" <<EOF
DOMAIN=${DOMAIN}
EMAIL=${EMAIL}
BOT_TOKEN=${BOT_TOKEN}
SUPPORT_CONTACT=${SUPPORT_CONTACT}
DB_PASSWORD=${DB_PASSWORD}
TELEGRAM_WEBHOOK_SECRET=${TELEGRAM_WEBHOOK_SECRET}
EOF
  )
  chmod 600 "${CONFIG_FILE}"
}

install_packages() {
  log "Installing prerequisites"
  apt-get update
  apt-get install -y ca-certificates curl gnupg git nginx certbot python3-certbot-nginx postgresql postgresql-contrib openssl ufw

  local major=0
  if command -v node >/dev/null 2>&1; then
    major="$(node -p 'Number(process.versions.node.split(".")[0])')"
  fi
  if [[ "${major}" -lt 20 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -y nodejs
  fi
  command -v node >/dev/null 2>&1 || die "Node.js was not installed."
  command -v npm >/dev/null 2>&1 || die "npm was not installed."
}

ensure_user() {
  if ! id "${APP_USER}" >/dev/null 2>&1; then
    useradd --system --home-dir "${APP_DIR}" --shell /usr/sbin/nologin --no-create-home "${APP_USER}"
  fi
}

ensure_database() {
  log "Preparing PostgreSQL"
  systemctl enable --now postgresql
  if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
    sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}'"
  fi
  if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
    sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER}"
  fi
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER}"
}

ensure_firewall() {
  if command -v ufw >/dev/null 2>&1; then
    if [[ -n "${SSH_CONNECTION:-}" ]]; then
      local ssh_port
      ssh_port="$(awk '{print $4}' <<< "${SSH_CONNECTION}")"
      [[ -n "${ssh_port}" ]] && ufw allow "${ssh_port}/tcp" || true
    fi
    ufw allow OpenSSH || true
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
  fi
}

sync_code() {
  log "Fetching application code"
  if [[ -d "${APP_DIR}/.git" ]]; then
    git -C "${APP_DIR}" -c safe.directory="${APP_DIR}" fetch --depth 1 origin main
    git -C "${APP_DIR}" -c safe.directory="${APP_DIR}" reset --hard origin/main
  else
    rm -rf "${APP_DIR}"
    git clone --depth 1 --branch main "${REPO_URL}" "${APP_DIR}"
  fi
}

write_env() {
  local env_file="${APP_DIR}/backend/.env"
  (
    umask 077
    cat > "${env_file}" <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=4000
DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@127.0.0.1:5432/${DB_NAME}?schema=public
BOT_TOKEN=${BOT_TOKEN}
AUTH_MAX_AGE_SECONDS=86400
ALLOW_DEV_AUTH=false
CORS_ORIGIN=https://${DOMAIN}
WEBAPP_URL=https://${DOMAIN}
TELEGRAM_WEBHOOK_SECRET=${TELEGRAM_WEBHOOK_SECRET}
SUPPORT_CONTACT=${SUPPORT_CONTACT}
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
VITE_API_URL=
EOF
  )
  chown "${APP_USER}:${APP_USER}" "${env_file}"
  chmod 600 "${env_file}"
}

run_as_app() {
  sudo -u "${APP_USER}" env HOME="${APP_DIR}" PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
    bash -c "cd '${APP_DIR}' && $*"
}

install_rollup_native() {
  local arch pkg version native_dir
  arch="$(uname -m)"
  if [[ "${arch}" == "aarch64" || "${arch}" == "arm64" ]]; then
    pkg="@rollup/rollup-linux-arm64-gnu"
  else
    pkg="@rollup/rollup-linux-x64-gnu"
  fi
  native_dir="${APP_DIR}/node_modules/${pkg}"
  if [[ -d "${native_dir}" ]]; then
    return 0
  fi
  version="$(run_as_app node -p "require('./node_modules/rollup/package.json').version")"
  log "Installing ${pkg}"
  run_as_app npm install --no-save --no-package-lock "${pkg}@${version}"
}

publish_frontend() {
  log "Allowing Nginx to read the Mini App files"
  chmod 755 /opt "${APP_DIR}" "${APP_DIR}/frontend" "${APP_DIR}/frontend/dist"
  find "${APP_DIR}/frontend/dist" -type d -exec chmod 755 {} +
  find "${APP_DIR}/frontend/dist" -type f -exec chmod 644 {} +
  [[ -f "${APP_DIR}/frontend/dist/index.html" ]] || die "The frontend build did not create index.html."
}

build_app() {
  log "Building the app and migrating the database"
  chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}"
  run_as_app npm ci
  install_rollup_native
  run_as_app "npm run db:generate -w backend && npm run build && npm run db:migrate && npm run db:seed"
  publish_frontend
}

write_service() {
  cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Hamrah Vam API
After=network.target postgresql.service
Requires=postgresql.service

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}/backend
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
EnvironmentFile=${APP_DIR}/backend/.env
ExecStart=$(command -v node) dist/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
  systemctl daemon-reload
  systemctl enable "${SERVICE_NAME}"
  systemctl restart "${SERVICE_NAME}"
}

nginx_http() {
  cat > "/etc/nginx/sites-available/${SERVICE_NAME}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    location ^~ /.well-known/acme-challenge/ {
        default_type text/plain;
        root ${WEBROOT};
        allow all;
    }

    root ${APP_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF
}

nginx_https() {
  cat > "/etc/nginx/sites-available/${SERVICE_NAME}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    location ^~ /.well-known/acme-challenge/ {
        default_type text/plain;
        root ${WEBROOT};
        allow all;
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${DOMAIN};

    ssl_certificate /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    ssl_session_timeout 1d;
    ssl_session_cache shared:VamSSL:10m;

    root ${APP_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF
}

enable_site() {
  ln -sfn "/etc/nginx/sites-available/${SERVICE_NAME}" "/etc/nginx/sites-enabled/${SERVICE_NAME}"
  rm -f /etc/nginx/sites-enabled/default
  nginx -t
  systemctl enable nginx
  systemctl restart nginx
}

dns_points_here() {
  local public_ip resolved
  public_ip="$(curl -4 -fsS --max-time 12 https://api.ipify.org || true)"
  resolved="$(getent ahostsv4 "${DOMAIN}" | awk '{print $1; exit}')"
  [[ -n "${public_ip}" && -n "${resolved}" && "${public_ip}" == "${resolved}" ]]
}

prepare_webroot() {
  install -d -m 755 /var/www "${WEBROOT}" "${WEBROOT}/.well-known" "${WEBROOT}/.well-known/acme-challenge"
  chmod 755 /var/www "${WEBROOT}" "${WEBROOT}/.well-known" "${WEBROOT}/.well-known/acme-challenge"
}

issue_certificate() {
  prepare_webroot
  if [[ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]]; then
    certbot renew --quiet || true
    return 0
  fi
  if ! dns_points_here; then
    printf '\nThe A record for %s does not point at this server yet.\n' "${DOMAIN}"
    printf 'Point the DNS record here, then run the same command again to issue SSL.\n'
    return 1
  fi
  if ! certbot certonly --webroot -w "${WEBROOT}" -d "${DOMAIN}" \
    --non-interactive --agree-tos -m "${EMAIL}" --keep-until-expiring; then
    printf '\nSSL was not issued. Let'\''s Encrypt received HTTP 403 for the challenge file.\n'
    printf 'DNS already reaches this server. Free port 80 for this Nginx and run the command again.\n'
    return 1
  fi
}

set_menu_button() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 \
    -H 'Content-Type: application/json' \
    -d "{\"menu_button\":{\"type\":\"web_app\",\"text\":\"Hamrah Vam\",\"web_app\":{\"url\":\"https://${DOMAIN}/\"}}}" \
    "https://api.telegram.org/bot${BOT_TOKEN}/setChatMenuButton" || true)"
  if [[ "${code}" != "200" ]]; then
    printf 'The bot menu button was not set. Enter https://%s/ manually in BotFather.\n' "${DOMAIN}"
  fi
}

wait_for_api() {
  local attempt
  for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    if curl -fsS --max-time 2 http://127.0.0.1:4000/api/health >/dev/null 2>&1; then
      return 0
    fi
    sleep 0.5
  done
  journalctl -u "${SERVICE_NAME}" -n 40 --no-pager || true
  die "The API service did not start. Check the log with: journalctl -u ${SERVICE_NAME}"
}

main() {
  printf 'Hamrah Vam installer\n'
  load_config
  if [[ ! -f "${CONFIG_FILE}" || "${RECONFIGURE}" -eq 1 ]]; then
    log "Installation details"
    printf 'The domain A record must already point at this server.\n' >/dev/tty || true
  fi
  prompt DOMAIN "Domain without https (example: app.example.com)"
  prompt EMAIL "Email for the SSL certificate"
  prompt BOT_TOKEN "Bot token from BotFather" secret
  prompt SUPPORT_CONTACT "Support username (example: @support)"
  if [[ -z "${DB_PASSWORD}" ]]; then
    DB_PASSWORD="$(openssl rand -hex 24)"
  fi
  if [[ -z "${TELEGRAM_WEBHOOK_SECRET}" ]]; then
    TELEGRAM_WEBHOOK_SECRET="$(openssl rand -hex 32)"
  fi
  validate_settings
  check_bot
  save_config

  install_packages
  ensure_user
  ensure_database
  ensure_firewall
  sync_code
  write_env
  build_app
  write_service
  wait_for_api

  nginx_http
  enable_site
  if issue_certificate; then
    nginx_https
    enable_site
    systemctl restart "${SERVICE_NAME}"
    wait_for_api
    set_menu_button
    printf '\nReady: https://%s/\n' "${DOMAIN}"
    printf 'In BotFather, set this URL with /newapp or Configure Mini App.\n'
  else
    printf '\nThe app is running on this server, but HTTPS is not active yet.\n'
    printf 'Fix the certificate error above, then run the same command again.\n'
  fi
  printf 'Settings are saved in %s. Run the same command again to update the app.\n' "${CONFIG_FILE}"
}

main "$@"
