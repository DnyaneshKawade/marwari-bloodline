import 'server-only'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import sharp, { type OverlayOptions } from 'sharp'
import { encode } from 'uqr'
import { publicId } from '../domain/access'
import { called, kind } from '../domain/breeding'
import { coatUrl } from '../domain/colours'
import { colourIn, type Language, type T } from '../domain/language'
import type { Moment } from '../domain/moments'
import type { Horse } from '../domain/types'
import { horsePath } from './share'
import { siteUrl } from './site'
import { openFile } from './uploads'

/** Tall for a status or story, wide for the preview of a link. */
export const SHAPES = { story: [1080, 1920], wide: [1200, 630] } as const
export type Shape = keyof typeof SHAPES

/** Raise this when the design changes, so that pictures kept by phones and by the host are made again. */
const DESIGN = 2
/** The address changes with everything the picture shows, so a kept picture is never out of date. code: from shareCode, for a picture whose QR code opens the showcase. */
export function cardUrl(h: Horse, shape: Shape, language: Language, code = '', news?: Moment) {
  const shown = [DESIGN, h.name, h.late, h.sex, h.gelding, h.born, h.born_year_only, h.colour, h.colour_name, h.height, h.photo, h.sire_name, h.sire_late, h.sire_status, h.dam_name, h.dam_late, h.dam_status, ...news ? [news] : []]
  return `/card/${h.id}?as=${shape}&l=${language}&v=${createHash('sha256').update(JSON.stringify(shown)).digest('hex').slice(0, 10)}${code && '&s=' + code}${news ? '&m=' + news.key : ''}`
}

const PLUM = '#5a0f1a', GOLD = '#c9973f', CREAM = '#f5e3c4', WHITE = '#ffffff'
const asset = (...p: string[]) => join(/* turbopackIgnore: true */ process.cwd(), ...p)
const FONTS = ['latin', 'devanagari', 'gurmukhi', 'gujarati', 'tamil', 'telugu', 'kannada', 'malayalam']
const FAMILIES = FONTS.map(f => `Anek ${f[0].toUpperCase()}${f.slice(1)}`).join(', ')
const escape = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
const draw = (text: string, font: string, file: string, width?: number) => sharp({ text: { text, font, fontfile: asset('server/fonts', file + '.ttf'), rgba: true, dpi: 72, ...(width && { width, wrap: 'word-char' as const }) } }).png().toBuffer({ resolveWithObject: true })

/** The host has no fonts of its own. Each one is used once, and from then on a name in any of these scripts finds its letters. */
let fonts: Promise<unknown> | undefined
const loadFonts = () => fonts ??= Promise.all([...FONTS.map(f => draw('a', 'Anek', `${f}-700`)), draw('a', 'Rozha One', 'title')])

type Style = { size: number; colour: string; width: number; lines?: number; title?: boolean }
type Piece = { input: Buffer; width: number; height: number }
/** Makes the letters smaller until the text fits its lines. */
async function write(text: string, { size, colour, width, lines = 1, title }: Style): Promise<Piece> {
  const markup = `<span foreground="${colour}">${escape(text)}</span>`
  for (let s = size; ; s = Math.floor(s * .88)) {
    const { data, info } = await draw(markup, title ? `Rozha One, ${FAMILIES} ${s}` : `${FAMILIES} Bold ${s}`, title ? 'title' : 'latin-700', width)
    if (info.height <= lines * s * 1.35 || s < 20) return info.height <= lines * size * 1.35 && info.width <= width ? { input: data, width: info.width, height: info.height } : cut(data, Math.min(info.width, width), Math.min(info.height, Math.floor(lines * size * 1.35)))
  }
}
const cut = async (data: Buffer, width: number, height: number): Promise<Piece> => ({ input: await sharp(data).extract({ left: 0, top: 0, width, height }).png().toBuffer(), width, height })

function qr(text: string, size: number) {
  const { data, size: n } = encode(text, { border: 3, ecc: 'M' })
  const path = data.flatMap((row, y) => row.flatMap((on, x) => on ? [`M${x} ${y}h1v1h-1z`] : [])).join('')
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${path}" fill="#2a0509"/></svg>`)).png().toBuffer()
}

/** Fills the space when little of the photo is lost. Otherwise the whole photo stands on a blurred copy, so that no head or leg is cut off. */
async function picture(h: Horse, width: number, height: number) {
  const file = h.photo ? await openFile(h.photo, false) : null
  if (!file) {
    const horse = await sharp(asset('public', coatUrl(h.colour).split('?')[0])).resize(Math.round(width * .86), Math.round(height * .86), { fit: 'inside' }).toBuffer()
    return sharp({ create: { width, height, channels: 3, background: '#eee3d2' } }).composite([{ input: horse, gravity: 'centre' }]).png({ compressionLevel: 1 }).toBuffer()
  }
  const photo = sharp(file.data), { width: w = 1, height: t = 1 } = await photo.metadata(), kept = Math.min(w / t, width / height) / Math.max(w / t, width / height)
  if (kept > .92) return photo.resize(width, height).png({ compressionLevel: 1 }).toBuffer()
  const [whole, behind] = await Promise.all([photo.clone().resize(width, height, { fit: 'inside' }).toBuffer(),
    photo.clone().resize(Math.round(width / 8), Math.round(height / 8)).blur(5).modulate({ brightness: .6 }).toBuffer()])
  return sharp(await sharp(behind).resize(width, height).toBuffer()).composite([{ input: whole, gravity: 'centre' }]).png({ compressionLevel: 1 }).toBuffer()
}

/** Writes the name of the studbook and the number of the horse in the corner of a large photo, so that a copy shows where it comes from. */
export async function withMark(photo: Buffer, id: number): Promise<Buffer> {
  await loadFonts()
  const { width = 0, height = 0 } = await sharp(photo).metadata(), size = Math.round(Math.max(16, Math.min(width, height) / 32)), pad = Math.round(size * .5)
  const text = await write(`Marwari Studbook  ${publicId(id)}`, { size, colour: WHITE, width: 2000 }), w = text.width + pad * 2, h = text.height + pad * 2
  if (w + pad > width || h + pad > height) return photo
  const back = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${pad}" fill="#000" fill-opacity=".42"/></svg>`)
  return sharp(photo).composite([{ input: back, left: width - w - pad, top: height - h - pad }, { input: text.input, left: width - w, top: height - h }]).jpeg({ quality: 82 }).toBuffer()
}

/** The picture people share. news: what it announces in a band across the photo, on the tall picture. It never holds a phone number, and a parent whose owner has not agreed says so. */
export async function makeCard(h: Horse, shape: Shape, t: T, share = '', news?: Moment): Promise<Buffer> {
  await loadFonts()
  const [W, H] = SHAPES[shape], tall = shape === 'story', on: OverlayOptions[] = []
  const put = (p: { input: Buffer }, left: number, top: number) => { on.push({ input: p.input, left: Math.round(left), top: Math.round(top) }) }
  const parent = (role: 'sire' | 'dam') => {
    const name = h[`${role}_name`], status = h[`${role}_status`], own = role === 'sire' ? 'Stallion' : 'Mare'
    if (!name || !status || status === 'rejected') return null
    return { label: t(role === 'sire' ? 'Sire' : 'Dam'), name: called({ name, late: h[`${role}_late`] }, t), sure: status === 'verified', mark: t(`${own} owner ${status === 'verified' ? 'verified' : 'not verified'}`) }
  }
  const parents = [parent('sire'), parent('dam')].filter(p => p !== null)
  const facts = [t(kind(h)), colourIn(t, h.colour, h.colour_name), h.born && t('born {date}', { date: h.born.slice(0, 4) }), h.height && t('{n} inches', { n: h.height })].filter(Boolean).join(', ')
  const pad = tall ? 72 : 44, left = tall ? pad : 600 + pad, room = W - left - pad, gap = tall ? 48 : 0, column = tall ? (room - gap) / 2 : room
  const picW = tall ? W : 600, band = tall && news ? 170 : 0, picH = tall ? 900 : H, code = publicId(h.id)

  const [photo, name, line, logo, brand, codeText, ...blocks] = await Promise.all([
    picture(h, picW, picH - band),
    write(called(h, t), { size: tall ? 100 : 66, colour: WHITE, width: room, lines: 2 }),
    write(facts, { size: tall ? 44 : 30, colour: CREAM, width: room, lines: 2 }),
    sharp(asset('public/logo.svg'), { density: 150 }).resize(tall ? 104 : 60).png().toBuffer(),
    write('Marwari Studbook', { size: tall ? 60 : 36, colour: WHITE, width: room - 130, title: true }),
    write(code, { size: tall ? 52 : 28, colour: GOLD, width: room }),
    ...parents.map(p => Promise.all([write(p.label, { size: tall ? 34 : 24, colour: GOLD, width: column }), write(p.name, { size: tall ? 52 : 36, colour: WHITE, width: column, lines: tall ? 2 : 1 }), write(p.mark, { size: tall ? 30 : 21, colour: p.sure ? '#a9e5b5' : CREAM, width: column - 40, lines: tall ? 2 : 1 })])),
  ])
  put({ input: photo }, 0, 0)
  if (tall) on.push({ input: { create: { width: W, height: 8, channels: 3, background: GOLD } }, left: 0, top: picH })
  else on.push({ input: { create: { width: 6, height: H, channels: 3, background: GOLD } }, left: picW, top: 0 })

  if (band) {
    on.push({ input: { create: { width: W, height: band, channels: 3, background: GOLD } }, left: 0, top: picH - band })
    const under = [news!.class && t(news!.class), news!.show].filter(Boolean).join(' · '), [head, foot] = await Promise.all([write(t(news!.title), { size: under ? 72 : 88, colour: '#2a0509', width: room }), under ? write(under, { size: 38, colour: '#2a0509', width: room }) : null])
    const high = head.height + (foot ? foot.height + 12 : 0), from = picH - band + (band - high) / 2
    put(head, (W - head.width) / 2, from); if (foot) put(foot, (W - foot.width) / 2, from + head.height + 12)
  }
  let y = tall ? picH + 64 : 44
  if (!tall) { put(codeText, left, y); y += codeText.height + 20 }
  put(name, left, y); y += name.height + (tall ? 30 : 18)
  put(line, left, y); y += line.height + (tall ? 52 : 34)
  // On the tall picture the parents stand side by side, on the wide one below each other.
  const labels = Math.max(0, ...blocks.map(b => b[0].height)), names = Math.max(0, ...blocks.map(b => b[1].height))
  for (const [i, [label, who, mark]] of blocks.entries()) {
    const x = tall ? left + i * (column + gap) : left, sure = parents[i].sure, dot = tall ? 28 : 20
    let at = y
    put(label, x, at); at += (tall ? labels : label.height) + (tall ? 16 : 10)
    put(who, x, at); at += (tall ? names : who.height) + (tall ? 20 : 12)
    put({ input: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${dot}" height="${dot}" viewBox="0 0 24 24" fill="none" stroke="${sure ? '#a9e5b5' : CREAM}" stroke-width="3.4" stroke-linecap="round"><path d="${sure ? 'M4 13l5 5L20 6' : 'M5 12h14'}"/></svg>`)).png().toBuffer() }, x, at - 2)
    put(mark, x + 40, at); at += mark.height + 26
    if (!tall) y = at
  }
  if (tall) {
    // Apps cover the lowest part of a story with their own buttons, so the code to scan stays above it.
    const size = 234, top = 1476, scan = await write(t('Scan to see the bloodline'), { size: 40, colour: WHITE, width: room - size - 36, lines: 2 })
    put({ input: await qr(siteUrl + horsePath(h.id, share), size) }, left, top)
    put(codeText, left + size + 36, top + (size - codeText.height - scan.height - 26) / 2); put(scan, left + size + 36, top + (size + codeText.height - scan.height + 26) / 2)
    const x = (W - 104 - 24 - brand.width) / 2
    put({ input: logo }, x, 1752); put(brand, x + 128, 1752 + (104 - brand.height) / 2)
  } else { put({ input: logo }, left, H - 44 - 60); put(brand, left + 76, H - 44 - 60 + (60 - brand.height) / 2) }
  return sharp({ create: { width: W, height: H, channels: 3, background: PLUM } }).composite(on).jpeg({ quality: 84 }).toBuffer()
}
