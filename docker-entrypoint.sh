#!/bin/sh
set -eu

if [ -z "${NEXTAUTH_SECRET:-}" ] && [ -z "${SECRET_KEY:-}" ]; then
  echo "Set NEXTAUTH_SECRET or SECRET_KEY in .env." >&2
  exit 1
fi

echo "Applying database migrations..."
./node_modules/.bin/prisma migrate deploy

echo "Starting Next.js on port ${PORT:-3013}..."
exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3013}"
