'use server'
import { canEdit } from '../../domain/access'
import { MAX_PHOTOS } from '../../domain/photos'
import { db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { lockHorse, log } from '../records'
import { forgetFiles, readFile, saveFile } from '../uploads'

export async function addFile(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), kind = f.get('kind') === 'dna' ? 'dna' : 'photo'
    const u = await readFile(f, 'file', kind === 'dna')
    if (!u) throw new Say('Choose a file first.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [n] = await t<{ n: number }[]>`select count(*)::int as n from files where horse_id = ${id} and kind = ${kind}`
      if (kind === 'photo' && n.n >= MAX_PHOTOS) throw new Say('A horse can have 5 photos. Remove one first.')
      if (kind === 'dna' && n.n >= 5) throw new Say('A horse can have 5 DNA reports. Ask admin if you need to send more.')
      if (kind === 'dna' && h.dna === 'verified') throw new Say('The DNA of this horse is already verified.')
      await saveFile(t, me, { horse: id }, kind, u)
      if (kind === 'dna') await t`update horses set dna = 'sent' where id = ${id}`
      await log(t, me, id, kind === 'dna' ? 'Sent a DNA report' : 'Added a photo')
    })
    return { ok: kind === 'dna' ? 'Report sent. Admin will check it.' : 'Photo added.' }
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
