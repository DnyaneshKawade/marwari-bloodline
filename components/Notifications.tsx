'use client'
import { useEffect, useState, useTransition } from 'react'
import { forgetPhone, savePhone, setNotify } from '@/server/actions/notify'
import { Icon } from './Icon'
import { useT } from './Language'

type Way = 'looking' | 'no' | 'iphone' | 'blocked' | 'off' | 'on'
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const able = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function wayNow(here: boolean): Promise<Way> {
  // An iPhone can do this only when the site was opened from the home screen.
  if (!able()) return /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iphone' : 'no'
  if (Notification.permission === 'denied') return 'blocked'
  const at = here && Notification.permission === 'granted' ? await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() : null
  return at ? 'on' : 'off'
}

/** Asks only after a press. here: the server knows this phone for this login. */
export function Notifications({ publicKey, here, approvals, foals, news }: { publicKey: string; here: boolean; approvals: boolean; foals: boolean; news: boolean }) {
  const t = useT(), [way, setWay] = useState<Way>('looking'), [problem, setProblem] = useState(''), [busy, start] = useTransition()
  useEffect(() => { let left = false; wayNow(here).catch(() => 'no' as const).then(w => { if (!left) setWay(w) }); return () => { left = true } }, [here])

  const on = () => start(async () => {
    setProblem('')
    try {
      if (await Notification.requestPermission() !== 'granted') { setWay(await wayNow(false)); return }
      await navigator.serviceWorker.register('/sw.js')
      const push = (await navigator.serviceWorker.ready).pushManager
      await (await push.getSubscription())?.unsubscribe()
      const { endpoint, keys } = (await push.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) })).toJSON()
      const r = await savePhone({ endpoint: endpoint ?? '', p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' })
      if (r.error) setProblem(r.error); else setWay('on')
    } catch (e) { console.error(e); setProblem(t('That did not work. Check your connection and try again.')) }
  })
  const off = () => start(async () => {
    setProblem('')
    try {
      const r = await forgetPhone()
      if (r.error) { setProblem(r.error); return }
      await (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe()
      setWay('off')
    } catch { setProblem(t('That did not work. Check your connection and try again.')) }
  })
  const choose = (kind: string, yes: boolean) => start(async () => { try { const r = await setNotify(kind, yes); setProblem(r.error ?? '') } catch { setProblem(t('That did not work. Check your connection and try again.')) } })

  return <div className="notify" aria-busy={busy}>
    {way === 'on' ? <><p className="ok">{t('Notifications are on for this phone.')}</p>
      <fieldset disabled={busy}><label className="tick"><input type="checkbox" checked={approvals} onChange={e => choose('approvals', e.target.checked)} />{t('Approvals and transfers')}</label>
        <label className="tick"><input type="checkbox" checked={foals} onChange={e => choose('foals', e.target.checked)} />{t('A foal is expected, 30 and 7 days before')}</label>
        <label className="tick"><input type="checkbox" checked={news} onChange={e => choose('news', e.target.checked)} />{t('News from farms you follow, and new followers, once a day')}</label></fieldset>
      <div><button className="quiet" disabled={busy} onClick={off}>{t('Turn off on this phone')}</button></div></>
      : way === 'iphone' ? <p>{t('On an iPhone, first press Share and "Add to Home Screen". Then open the site from there and turn notifications on.')}</p>
      : way === 'no' ? <p>{t('This browser cannot show notifications.')}</p>
      : way === 'blocked' ? <p>{t('Notifications are blocked for this site. Allow them in the settings of your browser, then open this page again.')}</p>
      : <><p>{t('Hear at once when an approval or a horse is waiting for you, and before a foal is due.')}</p><div><button disabled={busy || way === 'looking'} onClick={on}><Icon name="bell" />{t('Turn on notifications')}</button></div></>}
    {problem ? <p className="err" role="alert">{problem}</p> : null}</div>
}
