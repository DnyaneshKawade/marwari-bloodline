import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { NoteList } from '@/components/NoteList'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'

export const metadata: Metadata = { title: 'Notifications' }

/** The same list as in the panel behind the bell, for a message on the phone and for a computer. */
export default async function NotificationsPage() {
  const me = await needMember()
  if (me.status !== 'active') redirect('/')
  const t = await getT()
  return <div className="w page"><h1>{t('Notifications')}</h1><NoteList me={me} /></div>
}
