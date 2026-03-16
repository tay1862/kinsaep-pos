#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   DATABASE_URL=postgresql://... ./scripts/restore-db.sh ./backups/kinsaep_YYYYMMDD_HHMMSS.dump
# or
#   DB_HOST=localhost DB_PORT=5432 DB_NAME=kinsaep DB_USER=kinsaep DB_PASSWORD=secret ./scripts/restore-db.sh ./backup.dump
#
# Optional:
#   VERIFY_CHECKSUM=1

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <backup.dump>"
  exit 1
fi

BACKUP_FILE="$1"
if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

if ! command -v pg_restore >/dev/null 2>&1; then
  echo "pg_restore not found. Install PostgreSQL client tools first."
  exit 1
fi

if [[ "${VERIFY_CHECKSUM:-0}" == "1" ]]; then
  CHECKSUM_FILE="${BACKUP_FILE}.sha256"
  if [[ ! -f "${CHECKSUM_FILE}" ]]; then
    echo "Checksum file not found: ${CHECKSUM_FILE}"
    exit 1
  fi
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c "${CHECKSUM_FILE}"
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 -c "${CHECKSUM_FILE}"
  fi
fi

if [[ -n "${DATABASE_URL:-}" ]]; then
  pg_restore \
    --clean \
    --if-exists \
    --no-owner \
    --no-privileges \
    --dbname="${DATABASE_URL}" \
    "${BACKUP_FILE}"
else
  : "${DB_HOST:?DB_HOST is required when DATABASE_URL is not set}"
  : "${DB_PORT:=5432}"
  : "${DB_NAME:?DB_NAME is required when DATABASE_URL is not set}"
  : "${DB_USER:?DB_USER is required when DATABASE_URL is not set}"
  : "${DB_PASSWORD:?DB_PASSWORD is required when DATABASE_URL is not set}"

  PGPASSWORD="${DB_PASSWORD}" pg_restore \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${DB_NAME}" \
    --clean \
    --if-exists \
    --no-owner \
    --no-privileges \
    "${BACKUP_FILE}"
fi

echo "Restore completed from: ${BACKUP_FILE}"
