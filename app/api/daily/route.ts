import { daily } from '@/server/notify'

export const dynamic = 'force-dynamic'
/** Vercel calls this every morning. Anyone may call it: it works once a day, by day, and says nothing. */
export async function GET() {
  await daily()
  return new Response(null, { status: 204 })
}
