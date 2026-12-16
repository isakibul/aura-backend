#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   deploy-artifact.sh <app_key> <target_rel_path> <pm2_name> <has_prisma> <tarball_path>
# Example:
#   deploy-artifact.sh auth services/auth ecom-auth true /tmp/ecom-artifacts/auth.tar.gz

APP_KEY="$1"
TARGET_REL="$2"
PM2_NAME="$3"
HAS_PRISMA="$4"
TARBALL="$5"

BASE_DIR="${ECOM_APP_ROOT:-/var/www/ecom}"
TARGET_DIR="${BASE_DIR}/${TARGET_REL}"
STAGING_DIR="${BASE_DIR}/.staging/${APP_KEY}-$$"
ENV_STORE="${BASE_DIR}/env"

mkdir -p "$(dirname "$TARGET_DIR")" "$STAGING_DIR" "$ENV_STORE"

cleanup() {
  rm -rf "$STAGING_DIR" "$TARBALL"
}
trap cleanup EXIT

echo "==> Extracting ${APP_KEY} artifact..."
tar -xzf "$TARBALL" -C "$STAGING_DIR"

# Link persistent env file stored outside releases so redeploys never lose secrets.
if [[ "$APP_KEY" == "client" ]]; then
  ENV_FILE="${ENV_STORE}/client.env.local"
  if [[ -f "$ENV_FILE" ]]; then
    ln -sf "$ENV_FILE" "${STAGING_DIR}/.env.local"
  elif [[ -f "${TARGET_DIR}/.env.local" ]]; then
    cp "${TARGET_DIR}/.env.local" "${STAGING_DIR}/.env.local"
  fi
else
  ENV_FILE="${ENV_STORE}/${APP_KEY}.env"
  if [[ -f "$ENV_FILE" ]]; then
    ln -sf "$ENV_FILE" "${STAGING_DIR}/.env"
  elif [[ -f "${TARGET_DIR}/.env" ]]; then
    cp "${TARGET_DIR}/.env" "${STAGING_DIR}/.env"
  fi
fi

# Atomic directory swap
BACKUP_DIR="${TARGET_DIR}.prev"
rm -rf "$BACKUP_DIR"
if [[ -d "$TARGET_DIR" ]]; then
  mv "$TARGET_DIR" "$BACKUP_DIR"
fi
mv "$STAGING_DIR" "$TARGET_DIR"
rm -rf "$BACKUP_DIR"

# Run Prisma migrations for Postgres-backed services
if [[ "$HAS_PRISMA" == "true" ]]; then
  echo "==> Running Prisma migrations for ${APP_KEY}..."
  (
    cd "$TARGET_DIR"
    if [[ -f .env ]]; then
      set -a
      # shellcheck disable=SC1091
      source .env
      set +a
    fi
    npx prisma migrate deploy
  )
fi

echo "==> Reloading PM2 process ${PM2_NAME}..."
pm2 startOrReload "${BASE_DIR}/ecosystem.config.cjs" --only "$PM2_NAME" --update-env
pm2 save

echo "==> Deployed ${APP_KEY} (${PM2_NAME}) successfully!"
