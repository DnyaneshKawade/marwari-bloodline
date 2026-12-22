import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { readdir, readFile } from 'node:fs/promises'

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
await sql.end()
