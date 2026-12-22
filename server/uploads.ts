import 'server-only'
import sharp from 'sharp'
import type { Me } from '../domain/types'
import type { Tx } from './db'
import { Say } from './form'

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

export const saveFile = (t: Tx, me: Me, horse: number, kind: 'photo' | 'dna', u: Upload) => t`insert into files (horse_id, kind, mime, data, thumb, width, height, added_by) values (${horse}, ${kind}, ${u.mime}, ${u.data}, ${u.thumb ?? null}, ${u.width ?? null}, ${u.height ?? null}, ${me.id})`
