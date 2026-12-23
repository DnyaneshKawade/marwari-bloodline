import type { Metadata } from 'next'
import Link from 'next/link'
import { Form } from '@/components/Form'
import { resetPassword, setMember } from '@/server/actions/accounts'
import { startView } from '@/server/actions/support'
import { db } from '@/server/db'
import { needAdmin } from '@/server/page'

export const metadata: Metadata = { title: 'Members' }
export default async function Members() {
  const me = await needAdmin()
  const rows = await db()<{ id: number; name: string; farm: string; place: string; phone: string; status: string; role: string }[]>`select id, name, farm, place, phone, status, role from people where phone is not null order by id desc limit 1000`
  return <div className="w page"><h1>Members</h1><p><Link className="btn quiet" href="/log">Activity log</Link></p><ol className="people">{rows.map(p => <li key={p.id}><b>{p.name}</b><small>{[p.farm, p.place, p.phone, p.role === 'admin' ? 'admin' : p.status].filter(Boolean).join(', ')}</small>
    {p.id !== me.id ? <details><summary>Manage</summary><Form action={setMember}><input type="hidden" name="id" value={p.id} />{p.status === 'active' ? <button className="quiet" name="status" value="blocked">Block</button> : <button name="status" value="active">Approve</button>}</Form>
      <Form action={resetPassword} className="fields"><input type="hidden" name="id" value={p.id} /><label>New password<input name="password" autoComplete="off" minLength={8} required /></label><div><button className="quiet">Set password</button></div></Form>
      {p.role === 'member' && p.status !== 'blocked' ? <Form action={startView} className="fields"><input type="hidden" name="id" value={p.id} /><label>See the site as this member. What do you want to check?<input name="reason" autoComplete="off" minLength={5} maxLength={200} required /></label><p className="hint">You can look for 15 minutes and change nothing. The member sees the date and this reason under Settings.</p><div><button className="quiet">See as {p.name}</button></div></Form> : null}</details> : null}</li>)}</ol></div>
}
