// Makes the first admin from ADMIN_NAME, ADMIN_PHONE and ADMIN_PASSWORD. Does nothing once an admin exists.
import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { hashPassword, cleanPhone } from '../server/password.ts'

const sql = postgres(process.env.DATABASE_URL, { ...pg(process.env.DATABASE_URL ?? ''), max: 1 })
const [has] = await sql`select 1 from people where role = 'admin' limit 1`
if (!has) {
  const phone = cleanPhone(process.env.ADMIN_PHONE ?? ''), pw = process.env.ADMIN_PASSWORD ?? '', name = process.env.ADMIN_NAME?.trim() || 'Admin'
  if (!phone || pw.length < 10) console.error('No admin yet: set ADMIN_PHONE (10 digits) and ADMIN_PASSWORD (10+ characters), then deploy again.')
  else {
    await sql`insert into people (name, farm, phone, password, role, status) values (${name}, 'Register office', ${phone}, ${await hashPassword(pw)}, 'admin', 'active')
      on conflict (phone) do update set role = 'admin', status = 'active', password = excluded.password`
    console.log('First admin ready')
  }
}
await sql.end()
