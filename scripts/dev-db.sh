#!/usr/bin/env bash
# Idempotently init + start a local Postgres 16 in .data/pg (port 5432), db "lamma".
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN=/usr/lib/postgresql/16/bin
DATA="$ROOT/.data/pg"
PORT=5432
DB=lamma
PGUSER_OS=postgres

if [ "$(id -u)" = "0" ]; then
  RUN=(runuser -u "$PGUSER_OS" --)
  mkdir -p "$ROOT/.data"
  chmod 755 "$ROOT" "$ROOT/.data" 2>/dev/null || true
  # postgres user must be able to traverse parents of the data dir
  d="$ROOT"; while [ "$d" != "/" ]; do chmod o+x "$d" 2>/dev/null || true; d="$(dirname "$d")"; done
  mkdir -p "$DATA"; chown -R "$PGUSER_OS" "$DATA"; chmod 700 "$DATA"
else
  RUN=()
  mkdir -p "$DATA"; chmod 700 "$DATA"
fi

if [ ! -f "$DATA/PG_VERSION" ]; then
  "${RUN[@]}" "$BIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 >/dev/null
fi

if ! "${RUN[@]}" "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
  "${RUN[@]}" "$BIN/pg_ctl" -D "$DATA" -o "-p $PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=/tmp" \
    -l "$DATA/server.log" -w start >/dev/null
fi

if ! "${RUN[@]}" "$BIN/psql" -h 127.0.0.1 -p $PORT -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DB'" | grep -q 1; then
  "${RUN[@]}" "$BIN/createdb" -h 127.0.0.1 -p $PORT -U postgres "$DB"
fi

echo "Postgres running. DATABASE_URL=\"postgresql://postgres@127.0.0.1:$PORT/$DB\""
