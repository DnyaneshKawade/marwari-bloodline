import { redirect } from 'next/navigation'
import { needHorse } from '@/server/page'

/** Stud service is part of the edit page now. Old links still lead there. */
export default async function Stud({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id)
  redirect(`/horse/${h.id}/edit#stud`)
}
