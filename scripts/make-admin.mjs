// ADMIN_PASSWORD=... npm run make-admin -- 9876543210 "Full name"
import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { hashPassword, cleanPhone } from '../server/password.ts'

const [phoneIn, name] = process.argv.slice(2)
const phone = cleanPhone(phoneIn ?? ''), pw = process.env.ADMIN_PASSWORD ?? ''
if (!phone || !name || pw.length < 10) {
  console.error('Usage: ADMIN_PASSWORD=(10+ characters) npm run make-admin -- <10-digit mobile> "<name>"')
  process.exit(1)
}
const sql = postgres(process.env.DATABASE_URL, { ...pg(process.env.DATABASE_URL ?? ''), max: 1 })
await sql`insert into people (name, farm, phone, password, role, status) values (${name}, 'Register office', ${phone}, ${await hashPassword(pw)}, 'admin', 'active')
  on conflict (phone) do update set role = 'admin', status = 'active', password = excluded.password`
console.log('Admin ready:', name)
await sql.end()
