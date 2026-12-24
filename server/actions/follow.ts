'use server'
import { db } from '../db'
import { apart } from '../queries/blocks'
import { Say, type State, member, num, run } from '../form'

/** Follow a farm, or stop. Asking for the same twice changes nothing. */
export async function setFollow(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), farm = num(f, 'farm')
    if (f.get('follow') === 'yes') {
      const [there] = await db()`select 1 from people where id = ${farm} and id <> ${me.id} and status <> 'blocked'`
      if (!there || await apart(me.id, farm)) throw new Say('This member was not found.')
      await db()`insert into follows (follower_id, farm_id) values (${me.id}, ${farm}) on conflict do nothing`
    } else await db()`delete from follows where follower_id = ${me.id} and farm_id = ${farm}`
    return {}
  })
}
