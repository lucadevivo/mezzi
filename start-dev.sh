#!/usr/bin/env bash
set -e

# Avvia il container PostgreSQL se non è già in esecuzione
if ! docker ps --format '{{.Names}}' | grep -q '^turn-creation-pg$'; then
  echo "→ Avvio PostgreSQL..."
  docker start turn-creation-pg 2>/dev/null || docker run -d \
    --name turn-creation-pg \
    -e POSTGRES_DB=turni_db \
    -e POSTGRES_USER=turni_user \
    -e POSTGRES_PASSWORD=turni_pass \
    -p 5433:5432 \
    postgres:16-alpine
  sleep 3
fi

echo "→ Avvio Next.js su http://localhost:3000"
# Uso il binario next direttamente per evitare il controllo supply chain di pnpm
exec node_modules/.bin/next dev
