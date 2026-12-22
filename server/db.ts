import postgres from 'postgres'
import { pg } from './pg'

const g = globalThis as unknown as { sql?: ReturnType<typeof connect> }
function connect() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  return postgres(url, {
    ...pg(url),
    max: 5, idle_timeout: 20, // each copy of the site on Vercel has its own connections
    query_timeout: 15, // a pooler or network that goes silent must not take the whole site with it
    // Keep dates as 'YYYY-MM-DD' text, so no time zone can move them.
    types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  })
}
/** Connects on first use, so a build needs no database. */
export const db = () => (g.sql ??= connect())
/** The database, or a transaction in it. */
export type Sql = ReturnType<typeof db> | Tx
export type Tx = postgres.TransactionSql<{ date: string }>
