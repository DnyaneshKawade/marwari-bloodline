'use server'
import { db } from '../db'
import { Say, type State, member, run } from '../form'
import { log } from '../records'
import { forgetFiles, readFile, saveFile } from '../uploads'

/** One photo for each farm. A new one takes the place of the old one. */
export async function setFarmPhoto(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), u = await readFile(f, 'file', false)
    if (!u) throw new Say('Choose a photo first.')
    const old = await db().begin(async t => {
      await t`select 1 from people where id = ${me.id} for update`
      const gone = await t<{ id: string; stored: boolean }[]>`delete from files where person_id = ${me.id} returning id, stored`
      await saveFile(t, me, { person: me.id }, 'farm', u)
      await log(t, me, null, 'Changed the farm photo')
      return gone
    })
    await forgetFiles(old)
    return { ok: 'Photo saved.' }
  })
}

export async function removeFarmPhoto(): Promise<State> {
  return run(async () => {
    const me = await member()
    await forgetFiles(await db()<{ id: string; stored: boolean }[]>`delete from files where person_id = ${me.id} returning id, stored`)
    return { ok: 'Photo removed.' }
  })
}
