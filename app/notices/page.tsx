import type { Metadata } from 'next'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { today } from '@/domain/breeding'
import { LANGUAGES, isLanguage } from '@/domain/language'
import { NOTICE_MAX, stage } from '@/domain/notices'
import { addNotice, removeNotice } from '@/server/actions/notices'
import { areas } from '@/server/areas'
import { needAdmin } from '@/server/page'
import { allNotices } from '@/server/queries/notices'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Notices' }
const say = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export default async function Notices() {
  await needAdmin()
  const all = await allNotices(), now = today(), others = Object.keys(LANGUAGES).filter(isLanguage).filter(l => l !== 'en' && l !== 'hi')
  const field = (l: keyof typeof LANGUAGES, must: boolean) => <label key={l}>{LANGUAGES[l]}<textarea name={'body_' + l} lang={l} rows={3} maxLength={NOTICE_MAX} required={must} /></label>
  return <div className="w page"><h1>Notices</h1><p>A short message on top of every page. Whoever closes it does not see it again.</p>
    <Form action={addNotice} className="fields">{field('en', true)}{field('hi', true)}
      <details className="langmore"><summary>Other languages</summary><p className="hint">Without these, Marathi, Punjabi and Gujarati readers see the Hindi, and the others see the English.</p><div className="fields">{others.map(l => field(l, false))}</div></details>
      <label>Who sees it<select name="state" defaultValue=""><option value="">Everybody, visitors too</option>{areas({ state: '', district: '', taluka: '' }).states.map(s => <option key={s} value={s}>Members in {s}</option>)}</select></label>
      <label>First day<input type="date" name="from" defaultValue={now} required /></label><label>Last day<input type="date" name="to" min={now} required /></label>
      <div><button>Put up notice</button></div></Form>
    {all.length ? <><h2>Written so far</h2><ol className="people">{all.map(n => <li key={n.id}><b>{n.body.en}</b><span lang="hi">{n.body.hi}</span><small>{stage(n, now)}. {n.state ? `Members in ${n.state}` : 'Everybody'}, {say(n.from_day)} to {say(n.to_day)}. Closed by {n.closed} {n.closed === 1 ? 'member' : 'members'}.</small>
      <div><Confirm action={removeNotice} ask="Remove this notice for everybody?" forGood><input type="hidden" name="id" value={n.id} /></Confirm></div></li>)}</ol></> : null}</div>
}
