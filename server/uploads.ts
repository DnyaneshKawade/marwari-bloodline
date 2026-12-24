import 'server-only'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import type { Me } from '../domain/types'
import { db, type Tx } from './db'
import { Say } from './form'
import { smallKey, store } from './store'

export type Upload = { mime: string; data: Buffer; thumb?: Buffer; width?: number; height?: number }

export async function readFile(f: FormData, k: string, pdf: boolean): Promise<Upload | null> {
  const x = f.get(k)
  if (!(x instanceof File) || !x.size) return null
  if (x.size > 4e6) throw new Say('This file is too large. Use one under 4 MB.')
  const raw = Buffer.from(await x.arrayBuffer())
  if (pdf && raw.subarray(0, 5).toString() === '%PDF-') return { mime: 'application/pdf', data: raw }
  try {
    // Re-saving removes hidden details such as the place where the photo was taken.
    const img = sharp(raw, { limitInputPixels: 5e7 }).rotate().flatten({ background: '#fff' })
    const [full, thumb] = await Promise.all([
      img.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer({ resolveWithObject: true }),
      pdf ? undefined : img.clone().resize(640, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(),
    ])
    return { mime: 'image/jpeg', data: full.data, thumb, width: full.info.width, height: full.info.height }
  } catch { throw new Say(pdf ? 'Attach the report as a photo or PDF.' : 'This file is not a photo we can open. Try a JPG or PNG.') }
}

/** Keeps a file in the object store when one is set up, otherwise in the database. */
export async function saveFile(t: Tx, me: Me, of: { horse: number } | { person: number }, kind: 'photo' | 'dna' | 'farm', u: Upload) {
  const id = randomUUID(), s = store()
  if (s) await Promise.all([s.put(id, u.data, u.mime), u.thumb && s.put(smallKey(id), u.thumb, 'image/webp')])
  await t`insert into files (id, horse_id, person_id, kind, mime, data, thumb, width, height, stored, added_by, open, cover)
    values (${id}, ${'horse' in of ? of.horse : null}, ${'person' in of ? of.person : null}, ${kind}, ${u.mime}, ${s ? null : u.data}, ${s ? null : u.thumb ?? null}, ${u.width ?? null}, ${u.height ?? null}, ${!!s}, ${me.id}, ${kind === 'dna'},
      ${kind === 'photo'} and not exists (select 1 from files where horse_id = ${'horse' in of ? of.horse : null} and cover))`
  return id
}

type Kept = { id: string; stored: boolean }
/** Clears the object store after the rows are gone. A file left behind costs a little space and is not reachable, so a failure is only logged. */
export async function forgetFiles(files: Kept[]) {
  const s = store()
  if (s) await Promise.all(files.filter(f => f.stored).flatMap(f => [s.remove(f.id), s.remove(smallKey(f.id))])).catch(e => console.error(e))
}

export async function openFile(id: string, small: boolean): Promise<{ data: Buffer; small: boolean } | null> {
  const [f] = await db()<{ data: Buffer | null; is_small: boolean; stored: boolean }[]>`select ${small ? db()`coalesce(thumb, data)` : db()`data`} as data, ${small ? db()`thumb is not null` : db()`false`} as is_small, stored from files where id = ${id}`
  if (!f) return null
  if (!f.stored) return f.data && { data: f.data, small: f.is_small }
  const s = store()
  if (!s) throw new Error('This file is in the object store, but R2_* is not set')
  const thumb = small ? await s.get(smallKey(id)) : null, data = thumb ?? await s.get(id)
  return data && { data, small: !!thumb }
}
