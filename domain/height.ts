export const HEIGHT = { least: 20, most: 80 }
export const cm = (inches: number) => Math.round(inches * 2.54)
/** Reads "64.5", "64,5" or 64.5" as inches. NaN when it cannot be the height of a horse, null when empty. */
export function readHeight(v: string): number | null {
  const s = v.trim().replace(/\s*(?:inches|inch|in|"|”)\.?$/i, '').replace(',', '.')
  if (!s) return null
  const n = /^\d{2}(?:\.\d{1,2})?$/.test(s) ? +s : NaN
  return n >= HEIGHT.least && n <= HEIGHT.most ? n : NaN
}
