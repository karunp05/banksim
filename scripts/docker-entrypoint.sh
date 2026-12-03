#!/bin/sh
# Apply pending Prisma migrations to the SQLite volume, then start the server.
set -e

echo "[entrypoint] Applying database migrations..."
npx --no-install prisma migrate deploy

echo "[entrypoint] Starting: $*"
exec "$@"
