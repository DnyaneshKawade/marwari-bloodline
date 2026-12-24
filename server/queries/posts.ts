import 'server-only'
import { db } from '../db'
export type Post = { id: number; on: string; at: Date; text: string; photo: string | null }
/** The newest updates about a horse. Those of a blocked member are left out, and so are those between two members of whom one blocked the other. */
export const postsOf = (horse: number, me: number, most = 30) => db()<Post[]>`select p.id, (p.created_at at time zone 'Asia/Kolkata')::date as on, p.created_at as at, p.text, p.file_id as photo from posts p join people w on w.id = p.person_id
  where p.horse_id = ${horse} and w.status <> 'blocked' and not exists (select 1 from blocks b where (b.person_id = ${me} and b.blocked_id = w.id) or (b.person_id = w.id and b.blocked_id = ${me})) order by p.created_at desc, p.id desc limit ${most}`
