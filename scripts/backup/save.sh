#!/bin/bash
# Saves the database in $1/data.dump, with a fingerprint of the same moment. Reads only.
# DATABASE_URL may be the address the site uses: a dump needs a whole session, so the port of Supabase's transaction pooler is changed.
set -euo pipefail
cd "$(dirname "$0")"
export OUT="$1" URL="${DATABASE_URL/:6543\//:5432/}" PGTZ=UTC PGCONNECT_TIMEOUT=20
[[ "$URL" != *.supabase.co* ]] || export PGSSLMODE=require
psql "$URL" -XAtq -v ON_ERROR_STOP=1 <<'SQL'
begin isolation level repeatable read read only;
select pg_export_snapshot() as snapshot \gset
\setenv SNAPSHOT :snapshot
\! pg_dump "$URL" --snapshot="$SNAPSHOT" -Fc --no-owner --no-acl --schema=public --extension=pg_trgm -f "$OUT/data.dump" || rm -f "$OUT/data.dump"
\o | cat > "$OUT/fingerprint.txt"
\i fingerprint.sql
\o
commit;
SQL
[ -s "$OUT/data.dump" ] && [ -s "$OUT/fingerprint.txt" ] || { echo 'The backup could not be made.'; exit 1; }
