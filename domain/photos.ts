import { later } from './language.ts'

/** Photos of one horse. Kept low because the free database holds them all. The refusal in server/actions/files.ts names the number too. */
export const MAX_PHOTOS = 5

/** Four photos from fixed sides tell two horses apart. They count among the five. */
export const SIDES = { left: later('Left side'), right: later('Right side'), front: later('Front'), back: later('Back') } as const
export type Side = keyof typeof SIDES
export const isSide = (s: string): s is Side => Object.hasOwn(SIDES, s)
/** The slots still to fill, no more than there is room for. */
export const emptySides = (photos: { side: Side | null }[]) => (Object.keys(SIDES) as Side[]).filter(s => !photos.some(p => p.side === s)).slice(0, Math.max(0, MAX_PHOTOS - photos.length))
