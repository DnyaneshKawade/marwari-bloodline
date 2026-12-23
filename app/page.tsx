import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Filters } from '@/components/Filters'
import { Icon, Logo } from '@/components/Icon'
import { SearchBox } from '@/components/Search'
import { Welcome } from '@/components/Welcome'
import { Cards } from '@/components/ui'
import { seesAll } from '@/domain/access'
import { coatUrl } from '@/domain/colours'
import { rupees } from '@/domain/stud'
import { KINDS, NO_FILTERS, filterUrl, inUse, readFilters, toggle, type Kind } from '@/domain/search'
import { filtersOf } from '@/domain/sentence'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { placesNamed } from '@/server/place-names'
import { horseAreas, searchHorses, similar, totals } from '@/server/queries/search'

type V = string | string[] | undefined
const many = (v: V) => v === undefined ? [] : [v].flat()
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, V>> }) {
  const s = await searchParams, f = readFilters(k => many(s[k])), page = Math.min(500, Math.max(1, Math.trunc(+(many(s.page)[0] ?? 1)) || 1)), t = await getT(), used = inUse(f, t)
  if (!seesAll(await getMe())) { const to = filterUrl(f, page); return <Welcome q={f.q} to={to === '/' ? null : to} /> }
  const plain = filterUrl(f, page) === '/', [{ rows, count, more }, sum, areas] = await Promise.all([searchHorses(f, page), plain ? totals() : null, horseAreas()]), near = f.q && !count ? await similar(f.q) : []
  // No horse, owner or farm has this name, so it may be a sentence. What was chosen before stays, unless the sentence says something else.
  const meant = f.q && !count ? filtersOf(f.q, placesNamed) : null
  if (meant) redirect(filterUrl({ ...f, ...Object.fromEntries(Object.entries(meant).filter(([, v]) => Array.isArray(v) ? v.length : v)), q: meant.q }))
  return <>{plain ? <section className="hero"><div className="w"><div className="herotext"><h1>{t('Trace any Marwari horse')}</h1><p>{t('See its bloodline, foals and owners, and what has been verified.')}</p><SearchBox />
      <div className="row"><Link className="ghost" href="/farms"><Icon name="farm" />{t('Stud farms')}</Link><Link className="ghost" href="/ask"><Icon name="ask" />{t('Ask the studbook')}</Link><Link className="ghost" href="/following"><Icon name="list" />{t('News from farms')}</Link></div>
      {sum!.horses ? <dl><div><dt>{t('Horses')}</dt><dd>{sum!.horses.toLocaleString('en-IN')}</dd></div><div><dt>{t('Stud farms')}</dt><dd>{sum!.farms.toLocaleString('en-IN')}</dd></div><div><dt>{t('DNA verified')}</dt><dd>{sum!.dna.toLocaleString('en-IN')}</dd></div></dl> : null}</div>
      <div className="heroart" aria-hidden="true"><div className="arch">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={coatUrl('skewbald')} alt="" width={916} height={900} fetchPriority="high" /></div></div></div></section>
    : <div className="w listhead"><h1>{f.q ? t('Results for “{q}”', { q: f.q }) : t(f.type.length === 1 ? KINDS[f.type[0]] : 'Horses')}</h1><SearchBox start={f.q} key={filterUrl(f)} filters={f} /></div>}
    <div className="w"><div className="filterbar"><Filters now={f} count={used.length} areas={areas} /><nav className="filters" aria-label="Type"><Link href={filterUrl({ ...f, type: [] })} scroll={false} aria-current={!f.type.length ? 'true' : undefined}>{t('All')}</Link>{(Object.keys(KINDS) as Kind[]).map(k => <Link key={k} href={filterUrl({ ...f, type: toggle(f.type, k) })} scroll={false} aria-current={f.type.includes(k) ? 'true' : undefined}>{t(KINDS[k])}</Link>)}</nav></div>
      {plain ? null : <p className="found" role="status"><b>{t(count === 1 ? '{n} horse' : '{n} horses', { n: count.toLocaleString('en-IN') })}</b>{used.map(u => <Link key={u.name} className="chip" href={filterUrl(u.without)} scroll={false} aria-label={t('Remove filter {name}', { name: u.name })}>{u.name}<Icon name="x" size={16} /></Link>)}{used.length > 1 ? <Link href={filterUrl({ ...NO_FILTERS, q: f.q, type: f.type })} scroll={false}>{t('Clear all')}</Link> : null}</p>}
      {rows.length ? <Cards rows={rows} mark={f.stud || f.fee ? h => <span className="by">{h.stud_fee ? t('{fee} covering', { fee: rupees(h.stud_fee) }) : t('Ask for the charge')}</span> : undefined} /> : <div className="blank"><Logo size={120} /><h2>{t(plain ? 'The register is empty' : 'No horse matches this')}</h2><p>{t(plain ? 'Add the first horse to start its bloodline.' : 'Try a shorter name, or remove a filter.')}</p><div className="row"><Link className="btn" href={plain ? '/add' : '/'}>{t(plain ? 'Add a horse' : 'Show all horses')}</Link>{f.q.includes(' ') ? <Link className="btn quiet" href={`/ask?q=${encodeURIComponent(f.q)}`}><Icon name="ask" />{t('Ask the studbook')}</Link> : null}</div></div>}
      {near.length ? <section><h2>{t('No exact match. Similar names:')}</h2><Cards rows={near} /></section> : null}
      <div className="pager">{page > 1 ? <Link className="btn quiet" href={filterUrl(f, page - 1)}>{t('Previous')}</Link> : null}{more ? <Link className="btn quiet" href={filterUrl(f, page + 1)}>{t('More horses')}</Link> : null}</div></div></>
}
