import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icon'
import { LevelBar } from '@/components/Level'
import { called } from '@/domain/breeding'
import { BADGES, LEVELS, UNCHECKED_MOST, WAYS, levelOf, pointsOf } from '@/domain/levels'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { gapsOf, noteLevel, workOf } from '@/server/queries/levels'

export const metadata: Metadata = { title: 'My level and badges' }
const GAPS = 3

/** Where the member stands, what to do next, and how points are counted. Nobody is compared with anybody. */
export default async function Level() {
  const me = await needMember()
  if (me.role === 'admin' || me.status !== 'active') redirect('/settings')
  const [t, work, gaps] = await Promise.all([getT(), workOf(me.id), gapsOf(me.id, GAPS)])
  if (!work) redirect('/settings')
  const now = levelOf(pointsOf(work))
  if (!me.look) await noteLevel(me.id, now.at)
  return <div className="w page levelpage"><h1>{t('My level and badges')}</h1><section className="panel"><LevelBar work={work} /></section>
    <section><h2>{t('What you can do next')}</h2><ul className="todos">{gaps.map(g => <li key={g.id}><Link href={g.photo ? `/horse/${g.id}/edit` : `/horse/${g.id}/edit#photos`} prefetch={false}><Icon name="edit" /><span><b>{called(g, t)}</b><small>{t(g.photo ? 'Add the birth date, sire and dam' : 'Add a photo')}</small></span><Icon name="next" size={20} /></Link></li>)}
      <li><Link href="/add" prefetch={false}><Icon name="plus" /><span><b>{t('Add a horse')}</b></span><Icon name="next" size={20} /></Link></li></ul></section>
    <section><h2>{t('Badges')}</h2><ul className="badges all">{BADGES.map(b => { const has = Math.min(work[b.key], b.need), done = has === b.need; return <li key={b.name} className={done ? 'done' : undefined}><Icon name={done ? 'award' : 'lock'} /><b>{t(b.name)}</b><span>{has} / {b.need}</span></li> })}</ul></section>
    <section><h2>{t('How points are counted')}</h2><dl className="points">{WAYS.map(w => <div key={w.key}><dt>{t(w.name)}</dt><dd>+{w.each}</dd></div>)}</dl>
      <p>{t('Horses that nobody has confirmed bring {n} points at most. Points go away when the record is removed.', { n: UNCHECKED_MOST })}</p></section>
    <section><h2>{t('Levels')}</h2><dl className="points">{LEVELS.map((l, i) => <div key={l.name} className={i === now.at ? 'now' : undefined}><dt>{t(l.name)}</dt><dd>{l.from}</dd></div>)}</dl>
      <p className="hint">{t('For work on the studbook. It is not a check of the farm or its horses.')}</p></section></div>
}
