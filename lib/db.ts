import postgres from 'postgres'
import { pg } from './pg'

const g = globalThis as unknown as { sql?: ReturnType<typeof connect> }
function connect() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  return postgres(url, {
    ...pg(url),
    max: 8, // Supabase allows 15, and two copies of the site run for a moment during an update
    // Keep dates as 'YYYY-MM-DD' text, so no time zone can move them.
    types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  })
}
/** Connects on first use, so a build needs no database. */
export const db = () => (g.sql ??= connect())
export type Tx = postgres.TransactionSql<{ date: string }>
