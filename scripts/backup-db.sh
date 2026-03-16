#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   DATABASE_URL=postgresql://... ./scripts/backup-db.sh
# or
#   DB_HOST=localhost DB_PORT=5432 DB_NAME=kinsaep DB_USER=kinsaep DB_PASSWORD=secret ./scripts/backup-db.sh
#
# Optional:
#   BACKUP_DIR=./backups
#   RETENTION_DAYS=14

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/kinsaep_${TIMESTAMP}.dump"

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "pg_dump not found. Install PostgreSQL client tools first."
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

if [[ -n "${DATABASE_URL:-}" ]]; then
  pg_dump \
    --format=custom \
    --no-owner \
    --no-privileges \
    --file="${BACKUP_FILE}" \
    "${DATABASE_URL}"
else
  : "${DB_HOST:?DB_HOST is required when DATABASE_URL is not set}"
  : "${DB_PORT:=5432}"
  : "${DB_NAME:?DB_NAME is required when DATABASE_URL is not set}"
  : "${DB_USER:?DB_USER is required when DATABASE_URL is not set}"
  : "${DB_PASSWORD:?DB_PASSWORD is required when DATABASE_URL is not set}"

  PGPASSWORD="${DB_PASSWORD}" pg_dump \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${DB_NAME}" \
    --format=custom \
    --no-owner \
    --no-privileges \
    --file="${BACKUP_FILE}"
fi

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "${BACKUP_FILE}" > "${BACKUP_FILE}.sha256"
elif command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "${BACKUP_FILE}" > "${BACKUP_FILE}.sha256"
fi

find "${BACKUP_DIR}" -type f -name 'kinsaep_*.dump' -mtime +"${RETENTION_DAYS}" -delete
find "${BACKUP_DIR}" -type f -name 'kinsaep_*.dump.sha256' -mtime +"${RETENTION_DAYS}" -delete

echo "Backup completed: ${BACKUP_FILE}"
