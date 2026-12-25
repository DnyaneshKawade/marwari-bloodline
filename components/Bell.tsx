import { BellPanel } from './BellPanel'
import type { Me } from '@/domain/types'
import { getT } from '@/server/language'
import { freshOnes, notesFor } from '@/server/queries/notes'

/** The bell with the number of what is new. */
export async function Bell({ me }: { me: Me }) {
  const t = await getT()
  return <BellPanel n={freshOnes(await notesFor(me, t))} at={Date.now()} />
}
