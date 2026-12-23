import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { canEdit } from '../domain/access'
import { getMe } from './auth'
import { getHorse } from './queries/horses'

export async function needMember() {
  const me = await getMe()
  if (!me) redirect('/login')
  return me
}
export async function needAdmin() {
  const me = await getMe()
  if (me?.role !== 'admin' || me.status !== 'active') notFound()
  return me
}
export async function needHorse(id: string) {
  const me = await needMember(), h = await getHorse(+id)
  if (!h || me.status !== 'active' || !canEdit(me, h)) notFound()
  return { me, h }
}
