#!/bin/sh
set -eu

if [ -z "${NEXTAUTH_SECRET:-}" ] && [ -z "${SECRET_KEY:-}" ]; then
  echo "Set NEXTAUTH_SECRET or SECRET_KEY in .env." >&2
  exit 1
fi

echo "Applying database migrations..."
attempt=1
until ./node_modules/.bin/prisma migrate deploy; do
  if [ "$attempt" -ge 60 ]; then
    echo "Database did not become ready after 60 attempts. Check DB_HOST, DB_PORT and the db service." >&2
    exit 1
  fi
  echo "Database not ready yet (attempt ${attempt}/60); retrying in 2 seconds..." >&2
  attempt=$((attempt + 1))
  sleep 2
done

echo "Starting Next.js on port ${PORT:-3013}..."
exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3013}"
