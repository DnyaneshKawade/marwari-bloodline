import 'server-only'
import sharp from 'sharp'
import { SAME, SIZE, likeness, ready } from '../domain/photo-print'
import { db } from './db'
import { openFile } from './uploads'

/** The tiny grey copy that photos are compared by. */
export const printOf = async (photo: Buffer) => sharp(photo).greyscale().resize(SIZE, SIZE, { fit: 'fill' }).raw().toBuffer()

/** Photos in one round, so that a page or the daily run never waits long. The rest follow in the next round. */
const ROUND = 60, SECONDS = 15
/** Holds the new photos against all others, and writes down each pair on two horses that shows the same picture. */
export async function findSamePhotos() {
  const sql = db(), end = Date.now() + SECONDS * 1000
  const fresh = await sql<{ id: string; horse_id: number; print: Buffer | null }[]>`select id, horse_id, print from files where kind = 'photo' and not compared order by created_at limit ${ROUND}`
  if (!fresh.length) return
  const all = await sql<{ id: string; horse_id: number; print: Buffer }[]>`select id, horse_id, print from files where kind = 'photo' and compared and print is not null`
  for (const f of fresh) {
    if (Date.now() > end) return
    if (!f.print) {
      // From before photos had a print. One that cannot be opened is passed over, not tried for ever.
      const photo = await openFile(f.id, true)
      f.print = photo && await printOf(photo.data).catch(() => null)
    }
    if (f.print) {
      const mine = ready(f.print), same = all.filter(o => o.horse_id !== f.horse_id && likeness(mine, ready(o.print)) >= SAME)
      // Either photo may have been removed meanwhile.
      for (const o of same) await sql`insert into same_photos (a, b) select ${o.id}, ${f.id} where 2 = (select count(*) from files where id in (${o.id}, ${f.id})) on conflict do nothing`
      all.push({ id: f.id, horse_id: f.horse_id, print: f.print })
    }
    await sql`update files set print = ${f.print}, compared = true where id = ${f.id}`
  }
}

type Twin = { a: string; b: string; a_horse: number; b_horse: number; a_name: string; b_name: string; a_by: string; b_by: string }
/** For admin: the same picture on two horses, the newest first. a was there before b. */
export const samePhotos = () => db()<Twin[]>`select s.a, s.b, x.horse_id as a_horse, y.horse_id as b_horse, h.name as a_name, k.name as b_name, p.name as a_by, q.name as b_by
  from same_photos s join files x on x.id = s.a join files y on y.id = s.b join horses h on h.id = x.horse_id join horses k on k.id = y.horse_id join people p on p.id = x.added_by join people q on q.id = y.added_by
  where not s.fine and x.horse_id <> y.horse_id order by s.found_at desc limit 40`
export const countSamePhotos = async () => (await db()<{ n: number }[]>`select count(*)::int as n from same_photos s join files x on x.id = s.a join files y on y.id = s.b where not s.fine and x.horse_id <> y.horse_id`)[0].n
