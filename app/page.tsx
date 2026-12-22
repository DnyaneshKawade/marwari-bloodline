import Link from 'next/link'
import { Filters } from '@/components/Filters'
import { Icon, Logo } from '@/components/Icon'
import { SearchBox } from '@/components/Search'
import { Cards } from '@/components/ui'
import { coatUrl } from '@/domain/colours'
import { rupees } from '@/domain/stud'
import { KINDS, NO_FILTERS, filterUrl, inUse, readFilters, type Kind } from '@/domain/search'
import { horseAreas, searchHorses, totals } from '@/server/queries/search'

type V = string | string[] | undefined
const one = (v: V) => (Array.isArray(v) ? v[0] : v) ?? ''
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, V>> }) {
  const s = await searchParams, f = readFilters(k => one(s[k])), page = Math.min(500, Math.max(1, Math.trunc(+one(s.page)) || 1)), used = inUse(f)
  const plain = filterUrl(f, page) === '/', [{ rows, count, more }, sum, areas] = await Promise.all([searchHorses(f, page), plain ? totals() : null, horseAreas()])
  return <>{plain ? <section className="hero"><div className="w"><div className="herotext"><h1>Trace any Marwari horse</h1><p>See its bloodline, foals and owners, and what has been verified.</p><SearchBox />
      <div className="row"><Link className="ghost" href="/near"><Icon name="pin" />Near me</Link><Link className="ghost" href="/match"><Icon name="pair" />Check a pairing</Link></div>
      {sum!.horses ? <dl><div><dt>Horses</dt><dd>{sum!.horses.toLocaleString('en-IN')}</dd></div><div><dt>Stud farms</dt><dd>{sum!.farms.toLocaleString('en-IN')}</dd></div><div><dt>DNA verified</dt><dd>{sum!.dna.toLocaleString('en-IN')}</dd></div></dl> : null}</div>
      <div className="heroart" aria-hidden="true"><div className="arch">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={coatUrl('skewbald')} alt="" width={916} height={900} fetchPriority="high" /></div></div></div></section>
    : <div className="w listhead"><h1>{f.q ? `Results for “${f.q}”` : f.type ? KINDS[f.type] : 'Horses'}</h1><SearchBox start={f.q} key={filterUrl(f)} filters={f} /></div>}
    <div className="w"><div className="filterbar"><Filters now={f} count={used.length} areas={areas} /><nav className="filters" aria-label="Type"><Link href={filterUrl({ ...f, type: '' })} scroll={false} aria-current={!f.type ? 'true' : undefined}>All</Link>{(Object.keys(KINDS) as Kind[]).map(t => <Link key={t} href={filterUrl({ ...f, type: t })} scroll={false} aria-current={t === f.type ? 'true' : undefined}>{KINDS[t]}</Link>)}</nav></div>
      {plain ? null : <p className="found" role="status"><b>{count.toLocaleString('en-IN')} {count === 1 ? 'horse' : 'horses'}</b>{used.map(u => <Link key={u.name} className="chip" href={filterUrl(u.without)} scroll={false} aria-label={`Remove filter ${u.name}`}>{u.name}<Icon name="x" size={16} /></Link>)}{used.length > 1 ? <Link href={filterUrl({ ...NO_FILTERS, q: f.q, type: f.type })} scroll={false}>Clear all</Link> : null}</p>}
      {rows.length ? <Cards rows={rows} mark={f.stud ? h => <span className="by">{h.stud_fee ? `${rupees(h.stud_fee)} covering` : 'Ask for the charge'}</span> : undefined} /> : <div className="blank"><Logo size={120} /><h2>{plain ? 'The register is empty' : 'No horse matches this'}</h2><p>{plain ? 'Add the first horse to start its bloodline.' : 'Try a shorter name, or remove a filter.'}</p><Link className="btn" href={plain ? '/add' : '/'}>{plain ? 'Add a horse' : 'Show all horses'}</Link></div>}
      <div className="pager">{page > 1 ? <Link className="btn quiet" href={filterUrl(f, page - 1)}>Previous</Link> : null}{more ? <Link className="btn quiet" href={filterUrl(f, page + 1)}>More horses</Link> : null}</div></div></>
}
