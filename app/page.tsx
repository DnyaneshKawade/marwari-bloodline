import Link from 'next/link'
import { Icon, Logo } from '@/components/Icon'
import { SearchBox } from '@/components/Search'
import { Cards } from '@/components/ui'
import { coatUrl } from '@/domain/colours'
import { rupees } from '@/domain/stud'
import { TYPES, searchHorses, totals } from '@/server/queries/search'

type V = string | string[] | undefined
const one = (v: V) => (Array.isArray(v) ? v[0] : v) ?? ''
const NAMES = { stallion: 'Stallions', mare: 'Mares', colt: 'Colts', filly: 'Fillies' }
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, V>> }) {
  const s = await searchParams, q = one(s.q).slice(0, 60), type = one(s.type), dna = one(s.dna) === '1', stud = one(s.stud) === '1', page = Math.min(500, Math.max(1, Math.trunc(+one(s.page)) || 1))
  const plain = !q && !type && !dna && !stud && page === 1
  const [{ rows, more }, sum] = await Promise.all([searchHorses(q, type, page, { dna, stud }), plain ? totals() : null])
  const to = (o: { type?: string; dna?: boolean; stud?: boolean; page?: number }) => { const n = { type, dna, stud, page: 1, ...o }, p = new URLSearchParams({ ...(q && { q }), ...(n.type && { type: n.type }), ...(n.dna && { dna: '1' }), ...(n.stud && { stud: '1' }), ...(n.page > 1 && { page: String(n.page) }) }).toString(); return p ? '/?' + p : '/' }
  return <>{plain ? <section className="hero"><div className="w"><div className="herotext"><h1>Trace any Marwari horse</h1><p>See its bloodline, foals and owners, and what has been verified.</p><SearchBox />
      <div className="row"><Link className="ghost" href="/near"><Icon name="pin" />Near me</Link><Link className="ghost" href="/match"><Icon name="pair" />Check a pairing</Link></div>
      {sum!.horses ? <dl><div><dt>Horses</dt><dd>{sum!.horses.toLocaleString('en-IN')}</dd></div><div><dt>Stud farms</dt><dd>{sum!.farms.toLocaleString('en-IN')}</dd></div><div><dt>DNA verified</dt><dd>{sum!.dna.toLocaleString('en-IN')}</dd></div></dl> : null}</div>
      <div className="heroart" aria-hidden="true"><div className="arch">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={coatUrl('skewbald')} alt="" width={916} height={900} fetchPriority="high" /></div></div></div></section>
    : <div className="w listhead"><h1>{q ? `Results for “${q}”` : type in NAMES ? NAMES[type as keyof typeof NAMES] : 'Horses'}</h1><SearchBox start={q} key={q} /></div>}
    <div className="w"><nav className="filters" aria-label="Show"><Link href={to({ type: '' })} scroll={false} aria-current={!type ? 'true' : undefined}>All</Link>{TYPES.map(t => <Link key={t} href={to({ type: t })} scroll={false} aria-current={t === type ? 'true' : undefined}>{NAMES[t]}</Link>)}<Link href={to({ dna: !dna })} scroll={false} aria-current={dna ? 'true' : undefined}><Icon name="dna" size={18} />DNA verified</Link><Link href={to({ stud: !stud })} scroll={false} aria-current={stud ? 'true' : undefined}><Icon name="rupee" size={18} />At stud</Link></nav>
      {rows.length ? <Cards rows={rows} mark={stud ? h => <span className="by">{h.stud_fee ? `${rupees(h.stud_fee)} covering` : 'Ask for the charge'}</span> : undefined} /> : <div className="blank"><Logo size={120} /><h2>{plain ? 'The register is empty' : 'No horse matches this'}</h2><p>{plain ? 'Add the first horse to start its bloodline.' : 'Try a shorter name, or remove a filter.'}</p><Link className="btn" href={plain ? '/add' : '/'}>{plain ? 'Add a horse' : 'Show all horses'}</Link></div>}
      <div className="pager">{page > 1 ? <Link className="btn quiet" href={to({ page: page - 1 })}>Previous</Link> : null}{more ? <Link className="btn quiet" href={to({ page: page + 1 })}>More horses</Link> : null}</div></div></>
}
