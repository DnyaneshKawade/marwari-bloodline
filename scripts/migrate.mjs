import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { placeName } from '../domain/places.ts'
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
const [have] = await sql`select count(*)::int as n, count(*) filter (where taluka <> '')::int as talukas from places`
if (!have.n || !have.talukas) {
  const lines = gunzipSync(await readFile(new URL('places.tsv.gz', dir))).toString().split('\n')
  const rows = lines.map((l, i) => { const [name, district, state, pin, lat, lng, size, taluka] = l.split('\t'); return { id: i + 1, name, name_key: nameKey(name), taluka, district, state, pin, lat: +lat, lng: +lng, size: +size } })
  // The rows go into a second table that then takes the place of the first. The site reads the old list until that moment,
  // and a small database has far less to do than when every row is rewritten.
  await sql`drop table if exists places_next`
  await sql`create table places_next (like places including defaults)`
  await sql`alter table places_next enable row level security`
  for (let i = 0; i < rows.length; i += 10_000) await sql`insert into places_next select * from jsonb_populate_recordset(null::places_next, ${sql.json(rows.slice(i, i + 10_000))})`
  await sql`alter table places_next add primary key (id)`
  await sql.begin(async t => {
    await t`set local lock_timeout = '20s'`
    await t`alter table people drop constraint people_place_id_fkey`
    await t`drop table places`
    await t`alter table places_next rename to places`
    await t`alter index places_next_pkey rename to places_pkey`
    await t`create index places_name on places (name_key text_pattern_ops)`
    await t`create index places_pin on places (pin text_pattern_ops)`
    await t`create index places_area on places (state, district, taluka)`
    await t`alter table people add constraint people_place_id_fkey foreign key (place_id) references places`
    // Members keep their village. Only its district may be a newer one.
    for (const p of await t`select p.id as person, l.* from people p join places l on l.id = p.place_id`) await t`update people set place = ${placeName(p)} where id = ${p.person}`
  })
  await sql`analyze places`
  console.log(have.n ? 'updated' : 'added', rows.length, 'places')
}
await sql.end()
