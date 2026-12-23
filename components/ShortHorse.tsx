import { Locked } from '@/components/Locked'
import { Portrait } from '@/components/Portrait'
import { ProfileTop } from '@/components/Profile'
import { publicId } from '@/domain/access'
import { called, kind } from '@/domain/breeding'
import { colourIn } from '@/domain/language'
import type { Horse } from '@/domain/types'
import { getT } from '@/server/language'

/** What a visitor sees of a horse. The rest is not sent at all. */
export async function ShortHorse({ h }: { h: Horse }) {
  const t = await getT(), parents = (['sire', 'dam'] as const).flatMap(r => h[`${r}_name`] && h[`${r}_status`] !== 'rejected' ? [{ r, name: called({ name: h[`${r}_name`]!, late: h[`${r}_late`] }, t) }] : [])
  return <article className="w page horse short"><ProfileTop counts={[]} picture={<span className="face"><Portrait h={h} eager /></span>} />
    <div className="proname"><div><h1>{called(h, t)}</h1><p className="what">{[t(kind(h)), colourIn(t, h.colour, h.colour_name)].join(' · ')} · <span className="whole">{publicId(h.id)}</span></p></div></div>
    {parents.length ? <dl className="facts">{parents.map(p => <div key={p.r} style={{ display: 'contents' }}><dt>{t(p.r === 'sire' ? 'Sire' : 'Dam')}</dt><dd>{p.name}</dd></div>)}</dl> : null}
    <Locked next={`/horse/${h.id}`}>{t('Log in to see the bloodline, foals and owners.')}</Locked></article>
}
