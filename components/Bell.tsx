import { BellPanel } from './BellPanel'
import type { Me } from '@/domain/types'
import { getT } from '@/server/language'
import { freshOnes, notesFor } from '@/server/queries/notes'

/** The bell with the number of what is new. The page does not wait for the number. */
export function Bell({ me }: { me: Me }) {
  return <BellPanel fresh={getT().then(t => notesFor(me, t)).then(all => ({ n: freshOnes(all), at: Date.now() }))} />
}
