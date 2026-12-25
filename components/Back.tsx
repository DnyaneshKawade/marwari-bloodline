'use client'
import { useRouter } from 'next/navigation'
import { Icon } from './Icon'
import { useT } from './Language'

/** One step back. Who came straight from a shared link has no step to go back to, and gets the home page. */
export function Back() {
  const router = useRouter(), t = useT()
  return <button type="button" className="headbtn" aria-label={t('Go back')} onClick={() => { if (history.length > 1) router.back(); else router.push('/') }}><Icon name="back" size={26} /></button>
}
