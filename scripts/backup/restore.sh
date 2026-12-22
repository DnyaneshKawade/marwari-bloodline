#!/bin/bash
# Puts $1/data.dump into the empty database at RESTORE_URL and compares it with the fingerprint. Never touches a database that has tables.
set -euo pipefail
cd "$(dirname "$0")"
export PGTZ=UTC PGCONNECT_TIMEOUT=20
[[ "$RESTORE_URL" != *.supabase.co* ]] || export PGSSLMODE=require
run() { psql "$RESTORE_URL" -XAtq -v ON_ERROR_STOP=1 "$@"; }
[ "$(run -c "select count(*) from pg_tables where schemaname = 'public'")" = 0 ] || { echo 'This database already has tables. Restore into an empty one.'; exit 1; }
run -c 'drop schema public cascade'
pg_restore -d "$RESTORE_URL" --no-owner --no-acl --exit-on-error "$1/data.dump"
if diff "$1/fingerprint.txt" <(run -f fingerprint.sql); then echo "Restored and compared: $(wc -l < "$1/fingerprint.txt") tables, all the same"; else echo 'The restored data is not the same as the saved data.'; exit 1; fi
