'use server'
import { canEdit } from '../../domain/access'
import { MAX_VIDEOS, readVideo } from '../../domain/videos'
import type { Me } from '../../domain/types'
import { type Tx, db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { lockHorse, log } from '../records'

/** A form with a horse is about that horse, one without is about the member's own farm. Gives the horse, or null for the farm. */
async function place(t: Tx, me: Me, f: FormData) {
  if (!f.has('horse')) { await t`select 1 from people where id = ${me.id} for update`; return null }
  const id = num(f, 'horse')
  if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
  return id
}

export async function addVideo(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), v = readVideo(text(f, 'link', 600))
    if (!v) throw new Say('Paste the link of one public video or post on Instagram, YouTube or Facebook.')
    await db().begin(async t => {
      const horse = await place(t, me, f), mine = horse === null ? t`person_id = ${me.id}` : t`horse_id = ${horse}`
      const [n] = await t<{ n: number; same: number }[]>`select count(*)::int as n, (count(*) filter (where url = ${v.url}))::int as same from videos where ${mine}`
      if (n.same) throw new Say('This video is already here.')
      if (n.n >= MAX_VIDEOS) throw new Say('There is room for 3 videos. Remove one first.')
      await t`insert into videos (horse_id, person_id, url, added_by) values (${horse}, ${horse === null ? me.id : null}, ${v.url}, ${me.id})`
      await log(t, me, horse, 'Added a video link')
    })
    return { ok: 'Video added.' }
  })
}

export async function removeVideo(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'video')
    await db().begin(async t => {
      const horse = await place(t, me, f)
      const gone = await t`delete from videos where id = ${id} and ${horse === null ? t`person_id = ${me.id}` : t`horse_id = ${horse}`} returning 1`
      if (gone.length) await log(t, me, horse, 'Removed a video link')
    })
    return { ok: 'Video removed.' }
  })
}
