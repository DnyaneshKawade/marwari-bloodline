import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { resetPassword, setMember } from '@/lib/actions'
import { getMe } from '@/lib/auth'
import { db } from '@/lib/db'

export const metadata: Metadata = { title: 'Members' }
export default async function Members() {
  const me = await getMe()
  if (me?.role !== 'admin') notFound()
  const rows = await db()<{ id: number; name: string; farm: string; place: string; phone: string; status: string; role: string }[]>`select id, name, farm, place, phone, status, role from people where phone is not null order by id desc limit 1000`
  return <><h1 style={{ margin: '22px 0 14px' }}>Members</h1><ol>{rows.map(p => <li key={p.id}><h3>{p.name}</h3><small>{[p.farm, p.place, p.phone, p.role === 'admin' ? 'admin' : p.status].filter(Boolean).join(', ')}</small>
    {p.id !== me.id ? <details><summary>Manage</summary><Form action={setMember} className="in"><input type="hidden" name="id" value={p.id} />{p.status === 'active' ? <button className="q" name="status" value="blocked">Block</button> : <button name="status" value="active">Approve</button>}</Form>
      <Form action={resetPassword}><input type="hidden" name="id" value={p.id} /><label>New password<input name="password" autoComplete="off" minLength={8} required /></label><div><button className="q">Set password</button></div></Form></details> : null}</li>)}</ol></>
}
