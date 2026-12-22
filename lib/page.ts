import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { getMe } from './auth'
import { canEdit, getHorse } from './data'

export async function needMember() {
  const me = await getMe()
  if (!me) redirect('/login')
  return me
}
export async function needHorse(id: string) {
  const me = await needMember(), h = await getHorse(+id)
  if (!h || me.status !== 'active' || !canEdit(me, h)) notFound()
  return { me, h }
}
