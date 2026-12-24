'use server'
import { canEdit } from '../../domain/access'
import { MAX_PHOTOS, SIDES, isSide } from '../../domain/photos'
import { type Tx, db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { lockHorse, log } from '../records'
import { forgetFiles, readFile, saveFile } from '../uploads'

/** A side has one photo. The photo that had it before stays, without a side. */
const freeSide = (t: Tx, horse: number, side: string) => t`update files set side = null where horse_id = ${horse} and side = ${side}`

export async function addFile(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), kind = f.get('kind') === 'dna' ? 'dna' : 'photo', asked = text(f, 'side'), side = kind === 'photo' && isSide(asked) ? asked : null
    const u = await readFile(f, 'file', kind === 'dna')
    if (!u) throw new Say('Choose a file first.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [n] = await t<{ n: number }[]>`select count(*)::int as n from files where horse_id = ${id} and kind = ${kind}`
      if (kind === 'photo' && n.n >= MAX_PHOTOS) throw new Say('A horse can have 5 photos. Remove one first.')
      if (kind === 'dna' && n.n >= 5) throw new Say('A horse can have 5 DNA reports. Ask admin if you need to send more.')
      if (kind === 'dna' && h.dna === 'verified') throw new Say('The DNA of this horse is already verified.')
      const file = await saveFile(t, me, { horse: id }, kind, u)
      if (side) { await freeSide(t, id, side); await t`update files set side = ${side} where id = ${file}` }
      if (kind === 'dna') await t`update horses set dna = 'sent' where id = ${id}`
      await log(t, me, id, kind === 'dna' ? 'Sent a DNA report' : 'Added a photo')
    })
    return { ok: kind === 'dna' ? 'Report sent. Admin will check it.' : 'Photo added.' }
  })
}

/** For a report from the time when reports were private. */
export async function showReport(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), file = text(f, 'file')
    if (!/^[0-9a-f-]{36}$/.test(file)) throw new Say('Choose a file first.')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      if (!(await t`update files set open = true where id = ${file} and horse_id = ${id} and kind = 'dna' and not open returning 1`).length) throw new Say('Choose a file first.')
      await log(t, me, id, 'Opened a DNA report to everyone')
    })
    return { ok: 'Everyone can open the report now.' }
  })
}

export async function removePhoto(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), file = text(f, 'file')
    if (!/^[0-9a-f-]{36}$/.test(file)) throw new Say('This photo was not found.')
    const gone = await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      const files = await t<{ id: string; stored: boolean }[]>`delete from files where id = ${file} and horse_id = ${id} and kind = 'photo' returning id, stored`
      // The newest of the others takes the place of a removed cover.
      await t`update files set cover = true where id = (select id from files where horse_id = ${id} and kind = 'photo' order by created_at desc limit 1) and not exists (select 1 from files where horse_id = ${id} and cover)`
      await log(t, me, id, 'Removed a photo')
      return files
    })
    await forgetFiles(gone)
    return { ok: 'Photo removed.' }
  })
}

/** Says which side a photo shows, or that it shows none of the four. */
export async function setSide(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), file = text(f, 'file'), side = text(f, 'side')
    if (!/^[0-9a-f-]{36}$/.test(file) || side && !isSide(side)) throw new Say('This photo was not found.')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      if (side) await freeSide(t, id, side)
      if (!(await t`update files set side = ${side || null} where id = ${file} and horse_id = ${id} and kind = 'photo' returning 1`).length) throw new Say('This photo was not found.')
      await log(t, me, id, side && isSide(side) ? `Marked a photo: ${SIDES[side]}` : 'Took the side off a photo')
    })
    return {}
  })
}

export async function makeCover(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), file = text(f, 'file')
    if (!/^[0-9a-f-]{36}$/.test(file)) throw new Say('This photo was not found.')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      await t`update files set cover = false where horse_id = ${id} and cover`
      if (!(await t`update files set cover = true where id = ${file} and horse_id = ${id} and kind = 'photo' returning 1`).length) throw new Say('This photo was not found.')
      await log(t, me, id, 'Changed the cover photo')
    })
    return {}
  })
}
