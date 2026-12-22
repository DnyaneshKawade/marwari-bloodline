import Link from 'next/link'
import { Card } from '@/components/ui'
import { searchHorses } from '@/lib/data'

type Search = { q?: string | string[]; type?: string | string[]; page?: string | string[] }
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? ''
export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams, q = one(s.q).slice(0, 60), type = one(s.type), page = Math.min(1000, Math.max(1, Math.trunc(+one(s.page)) || 1))
  const { rows, more } = await searchHorses(q, type, page)
  const to = (t: string, p = 1) => '/?' + new URLSearchParams({ ...(q && { q }), ...(t && { type: t }), ...(p > 1 && { page: String(p) }) })
  return <><h1 style={{ margin: '22px 0 14px' }}>Find a horse</h1>
    <form className="find" action="/" style={{ maxWidth: 'none' }}><input name="q" type="search" aria-label="Search" placeholder="Horse, owner, stud farm or ID" defaultValue={q} key={q} />{type ? <input type="hidden" name="type" value={type} /> : null}<button>Search</button></form>
    <div className="row chips">{[['', 'All'], ['stallion', 'Stallion'], ['mare', 'Mare'], ['colt', 'Colt'], ['filly', 'Filly']].map(([t, n]) => <Link key={t} href={to(t)} prefetch={false} aria-current={t === type ? 'true' : undefined}>{n}</Link>)}</div>
    {rows.length ? <div className="grid">{rows.map(h => <Card key={h.id} h={h} />)}</div> : <p>{q || type ? 'No horse or owner matches this. Try a shorter name.' : 'No horses yet.'}</p>}
    <div className="row" style={{ marginTop: 20 }}>{page > 1 ? <Link className="btn q" href={to(type, page - 1)}>Newer</Link> : null}{more ? <Link className="btn q" href={to(type, page + 1)}>Older horses</Link> : null}</div></>
}
