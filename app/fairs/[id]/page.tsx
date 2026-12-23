import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Confirm } from '@/components/Confirm'
import { FairForm } from '@/components/FairForm'
import { Icon } from '@/components/Icon'
import { Locked } from '@/components/Locked'
import { Share } from '@/components/Share'
import { Tiles, fairDays } from '@/components/ui'
import { seesAll } from '@/domain/access'
import { today } from '@/domain/breeding'
import { hasBegun } from '@/domain/fairs'
import { SHOW_CLASSES } from '@/domain/shows'
import { removeFair } from '@/server/actions/fairs'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { getFair, winnersOf } from '@/server/queries/fairs'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await getFair(+(await params).id)
  return f ? { title: f.name, description: `${f.name}, ${[f.place, f.state].filter(Boolean).join(', ')}, ${fairDays(f)}. Results on Marwari Studbook.` } : { title: 'Not found' }
}

export default async function FairPage({ params }: P) {
  const f = await getFair(+(await params).id)
  if (!f) notFound()
  const [me, t, won] = await Promise.all([getMe(), getT(), winnersOf(f.id)]), where = [f.place, f.state].filter(Boolean).join(', '), begun = hasBegun(f, today())
  return <div className="w page"><h1>{f.name}</h1><p className="place"><Icon name="calendar" size={20} /><span>{fairDays(f)}</span></p>
    <p className="place"><Icon name="pin" size={20} /><span>{where}. <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} target="_blank" rel="noopener noreferrer">{t('See {place} on Google Maps', { place: f.place })}</a></span></p>
    {f.note ? <p style={{ whiteSpace: 'pre-line' }}>{f.note}</p> : null}
    <div className="row"><Share title={f.name} text={`${f.name}, ${where}, ${fairDays(f)}`} url={`${siteUrl}/fairs/${f.id}`} /><Link className="ghost" href="/fairs">{t('All fairs and shows')}</Link></div>
    {begun && !seesAll(me) ? <Locked next={`/fairs/${f.id}`}>{t('Log in to see the winners.')}</Locked> : begun ? <section><h2>{t('Results')}</h2>{won.length ? SHOW_CLASSES.filter(c => won.some(w => w.class === c)).map(c => <div key={c} className="fairclass"><h3>{t(c)}</h3><Tiles later rows={won.filter(w => w.class === c)} note={w => <small className="good">{t(w.result)}</small>} /></div>) : <p>{t('No verified result yet.')}</p>}
      <p className="hint">{t('Did your horse win here? Open its page, then Shows, and add the result. It appears here once admin has checked it.')}</p></section> : null}
    {me?.role === 'admin' && me.status === 'active' ? <section><h2>For admin</h2><details><summary className="btn quiet"><Icon name="edit" />Correct this fair</summary><FairForm fair={f} /></details>
      <div><Confirm action={removeFair} ask="Remove this fair from the calendar? The results stay with the horses."><input type="hidden" name="id" value={f.id} /></Confirm></div></section> : null}</div>
}
