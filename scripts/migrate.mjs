import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { nameKey } from '../domain/breeding.ts'
import { readdir, readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'

if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is not set. Add it to the environment variables and deploy again.'); process.exit(1) }
const sql = postgres(process.env.DATABASE_URL, { ...pg(process.env.DATABASE_URL ?? ''), max: 1, onnotice: () => {} })
await sql`create table if not exists migrations (name text primary key)`
const done = new Set((await sql`select name from migrations`).map(r => r.name))
const dir = new URL('../db/', import.meta.url)
for (const name of (await readdir(dir)).filter(n => n.endsWith('.sql')).sort()) {
  if (done.has(name)) continue
  const text = await readFile(new URL(name, dir), 'utf8')
  await sql.begin(async t => { await t.unsafe(text); await t`insert into migrations values (${name})` })
  console.log('applied', name)
}
// The list of places. The line number is the id, so new places may only be added at the end of the file.
if (!(await sql`select 1 from places limit 1`).length) {
  const lines = gunzipSync(await readFile(new URL('places.tsv.gz', dir))).toString().split('\n')
  const rows = lines.map((l, i) => { const [name, district, state, pin, lat, lng, size] = l.split('\t'); return { id: i + 1, name, name_key: nameKey(name), district, state, pin, lat: +lat, lng: +lng, size: +size } })
  await sql.begin(async t => {
    for (let i = 0; i < rows.length; i += 20_000) await t`insert into places select * from jsonb_populate_recordset(null::places, ${sql.json(rows.slice(i, i + 20_000))})`
  })
  console.log('added', rows.length, 'places')
}
await sql.end()
