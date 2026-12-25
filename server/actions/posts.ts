'use server'
import { canEdit } from '../../domain/access'
import { MAX_PHOTOS } from '../../domain/photos'
import type { Me } from '../../domain/types'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, lines, member, num, run } from '../form'
import { lockHorse, log } from '../records'
import { readFile, saveFile } from '../uploads'

async function write(me: Me, f: FormData, needsText: boolean) {
  const id = num(f, 'horse'), said = lines(f, 'text', 300), photo = await readFile(f, 'photo', false)
  if (!said && (needsText || !photo)) throw new Say(needsText ? 'Write what is new.' : 'Add a photo, or write what is new.')
  if (me.role !== 'admin' && await tooMany('post:' + me.id, 20, 1440)) throw new Say('That is enough for today')
  await db().begin(async t => {
    if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
    const [{ n }] = await t<{ n: number }[]>`select count(*)::int as n from files where horse_id = ${id} and kind = 'photo'`
    if (photo && n >= MAX_PHOTOS) throw new Say('A horse can have 5 photos. Remove one first.')
    const file = photo && await saveFile(t, me, { horse: id }, 'photo', photo)
    // A photo without words is news by itself.
    if (!said) return log(t, me, id, 'Added a photo')
    await t`insert into posts (horse_id, person_id, text, file_id) values (${id}, ${me.id}, ${said}, ${file})`
    await log(t, me, id, 'Wrote an update')
  })
  return id
}
export async function addPost(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    await write(me, f, true)
    return { ok: 'Update added.' }
  })
}
/** From the home page: a photo, words or both. It leads to the horse, where it can be seen. */
export async function share(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    return { to: `/horse/${await write(me, f, false)}?shared#photos` }
  })
}

export async function removePost(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), post = num(f, 'post')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      if ((await t`delete from posts where id = ${post} and horse_id = ${id} returning 1`).length) await log(t, me, id, 'Removed an update')
    })
    return { ok: 'Update removed.' }
  })
}
