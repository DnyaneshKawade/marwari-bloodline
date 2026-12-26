'use server'
import { db } from '../db'
import type { Me } from '../../domain/types'
import { apart } from '../queries/blocks'
import { Say, type State, member, num, run } from '../form'

async function change(me: Me, farm: number, follow: boolean) {
  if (!follow) return void await db()`delete from follows where follower_id = ${me.id} and farm_id = ${farm}`
  const [there] = await db()`select 1 from people where id = ${farm} and id <> ${me.id} and phone is not null and status <> 'blocked'`
  if (!there || await apart(me.id, farm)) throw new Say('This member was not found.')
  await db()`insert into follows (follower_id, farm_id) values (${me.id}, ${farm}) on conflict do nothing`
}
/** Follow a farm, or stop. Asking for the same twice changes nothing. */
export async function setFollow(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    await change(me, num(f, 'farm'), f.get('follow') === 'yes')
    return {}
  })
}
/** The same from a suggested post. The page is not drawn anew, or the post would jump away under the finger. */
export async function followHere(farm: number, follow: boolean) {
  const me = await member()
  await change(me, Number.isInteger(farm) && farm > 0 && farm <= 2147483647 ? farm : 0, follow === true)
}
