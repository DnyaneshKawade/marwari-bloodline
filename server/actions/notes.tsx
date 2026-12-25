'use server'
import type { ReactNode } from 'react'
import { NoteList } from '@/components/NoteList'
import { member } from '../form'

/** What the panel shows, read when it opens. Showing it is having seen it. */
export async function openNotes(): Promise<ReactNode> {
  const me = await member()
  return <NoteList me={me} />
}
