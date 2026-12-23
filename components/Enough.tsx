import { Locked } from './Locked'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'

/** Stands in place of a page for somebody who opened as much as one person can in a day. */
export async function Enough({ next }: { next: string }) {
  const [me, t] = await Promise.all([getMe(), getT()])
  return <div className="w page"><h1>{t('That is enough for today')}</h1>{me ? <p className="note">{t('You have opened very many horses today. Please come back tomorrow, or write to admin if you need more.')}</p> : <Locked next={next}>{t('Many horses were opened from this internet address today. Log in to see more.')}</Locked>}</div>
}
