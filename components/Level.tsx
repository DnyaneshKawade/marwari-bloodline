import Link from 'next/link'
import { Icon } from './Icon'
import { earned, levelOf, pointsOf, type Work } from '@/domain/levels'
import { getT } from '@/server/language'

/** How far the next level is. Only the member sees this. */
export async function LevelBar({ work }: { work: Work }) {
  const t = await getT(), l = levelOf(pointsOf(work))
  return <div className="levelbar"><p><b>{t(l.name)}</b><span>{t('Points: {n}', { n: l.points.toLocaleString('en-IN') })}</span></p>
    {l.next ? <><progress value={l.next.done} max={l.next.all} aria-label={t(l.next.name)} /><p>{t('Points still needed for {level}: {n}', { level: t(l.next.name), n: l.next.left })}</p></> : <p>{t('You have reached the highest level.')}</p>}</div>
}

/** The level and badges of a member, as everybody sees them. Says plainly that it is no check of the farm. */
export async function LevelChip({ work, mine }: { work: Work; mine: boolean }) {
  const t = await getT(), l = levelOf(pointsOf(work)), badges = earned(work)
  if (!l.at && !badges.length && !mine) return null
  return <details className="level"><summary><span className={`levelchip lv${l.at}`}><Icon name="award" size={18} />{t(l.name)}</span></summary>
    {badges.length ? <ul className="badges">{badges.map(b => <li key={b.name}><Icon name="check" size={18} />{t(b.name)}</li>)}</ul> : null}
    <p className="hint">{t('For work on the studbook. It is not a check of the farm or its horses.')}</p>
    {mine ? <p><Link className="link" href="/level">{t('My level and badges')}</Link></p> : null}</details>
}
