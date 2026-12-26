'use server'
import { isNews } from '../../domain/news'
import { db } from '../db'
import { type State, member, num, run } from '../form'

/** Show less like this post, or take it back. The page is not drawn anew, so that nothing jumps under the finger. */
export async function showLess(horse: number, kind: string, less: boolean) {
  const me = await member()
  if (!Number.isInteger(horse) || horse < 1 || horse > 2147483647 || !isNews(kind)) return
  if (less !== true) return void await db()`delete from show_less where person_id = ${me.id} and horse_id = ${horse}`
  await db()`insert into show_less (person_id, horse_id, farm_id, kind) select ${me.id}, id, owner_id, ${kind} from horses where id = ${horse} and hold is null and owner_id is not null and owner_id <> ${me.id}
    on conflict (person_id, horse_id) do update set farm_id = excluded.farm_id, kind = excluded.kind, at = now()`
}
/** The same from the list in Settings. */
export async function showAgain(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    await db()`delete from show_less where person_id = ${me.id} and horse_id = ${num(f, 'horse')}`
    return {}
  })
}
