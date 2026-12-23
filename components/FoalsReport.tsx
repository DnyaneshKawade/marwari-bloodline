import Link from 'next/link'
import { Icon } from './Icon'
import { called } from '@/domain/breeding'
import { topRows } from '@/domain/foals'
import { colourIn } from '@/domain/language'
import { getT } from '@/server/language'
import type { FoalReport } from '@/server/queries/horses'

/** One bar for each row, all in one colour. A single foal is a short bar, not a full one. The number stands beside it, so the list can be read without the bars. */
const Bars = ({ name, rows }: { name: string; rows: { of: string; n: number }[] }) => { const most = Math.max(4, ...rows.map(r => r.n)); return <div><h4>{name}</h4><ul className="bars">{rows.map(r => <li key={r.of}><span>{r.of}</span><i aria-hidden="true"><i style={{ width: `${r.n / most * 100}%` }} /></i><b>{r.n}</b></li>)}</ul></div> }

/** How the foals of a horse spread over years and colours, and which of them won at shows. */
export async function FoalsReport({ r, all }: { r: FoalReport; all: number }) {
  const t = await getT(), other = t('Other')
  return <div className="foalreport"><h3>{t('Foals in numbers')}</h3>
    {all > 2 ? <div className="foaltwo"><Bars name={t('By year of birth')} rows={topRows(r.years, 10).map(y => ({ ...y, of: y.of === null ? t('Earlier') : y.of || t('Not known') }))} />
      <Bars name={t('By colour')} rows={topRows(r.colours, 8).map(c => ({ ...c, of: c.of === null || c.of === 'other' ? other : colourIn(t, c.of, '') })).reduce<{ of: string; n: number }[]>((a, c) => { const same = a.find(x => x.of === c.of); if (same) same.n += c.n; else a.push(c); return a }, [])} /></div> : null}
    {r.won ? <><h4>{t(r.won === 1 ? '{n} foal with a verified show result' : '{n} foals with a verified show result', { n: r.won })}</h4><ul className="wins">{r.winners.map(w => <li key={w.id}><Icon name="award" size={30} /><div><b><Link href={`/horse/${w.id}`} prefetch={false}>{called(w, t)}</Link></b><span>{t(w.result)}, {t(w.class)}</span><span>{w.show}, {w.year}</span>{w.more ? <span>{t('and {n} more', { n: w.more })}</span> : null}</div></li>)}</ul></> : null}</div>
}
