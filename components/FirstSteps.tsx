import Link from 'next/link'
import { Icon } from './Icon'
import { memberSteps } from '@/domain/steps'
import { getT } from '@/server/language'
import type { Beginning } from '@/server/queries/beginning'

/** What a new member can do next. Only the next step is a button, and the list goes away when all is done. */
export async function FirstSteps({ at }: { at: Beginning }) {
  const t = await getT(), steps = memberSteps(at), done = steps.filter(s => s.done).length, next = steps.find(s => !s.done)
  if (!next) return null
  return <section className="panel firststeps"><h2>{t('Your first steps')}</h2><p>{t('{n} of {all} done', { n: done, all: steps.length })}</p><progress value={done} max={steps.length} aria-label={t('Your first steps')} />
    <ol>{steps.map(s => <li key={s.name} className={s.done ? 'done' : undefined}><Icon name={s.done ? 'check' : 'dash'} size={20} /><span>{t(s.name)}</span></li>)}</ol>
    <Link className="btn" href={next.to || '/add'} prefetch={false}>{t(next === steps[2] ? 'Add your first horse' : next === steps[3] ? 'Add photo' : 'Share your horse')}</Link></section>
}
