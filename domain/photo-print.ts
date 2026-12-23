/** Tells whether two photos are the same picture, also after one was made smaller, saved again, sent through WhatsApp, or cut a little at its edges. No AI and no outside service.
 *  Of each photo we keep SIZE x SIZE grey dots. To compare, one is cut at its edges in many ways until it fits the other best. */
export const SIZE = 32
/** The most that may be missing on one side. */
const CUT = 0.16
/** From this likeness on, two photos are taken as the same. Measured on 999 photos of horses, see specs/0043-same-photo.md. */
export const SAME = 0.93

type Box = [left: number, top: number, right: number, bottom: number]
/** The part of a photo inside the box, as n x n dots with mean 0 and length 1. */
function part(grey: ArrayLike<number>, [l, t, r, b]: Box, n: number, out: Float32Array) {
  const w = (1 - l - r) * SIZE / n, h = (1 - t - b) * SIZE / n
  let sum = 0, i = 0
  for (let y = 0; y < n; y++) {
    const fy = Math.min(SIZE - 1, Math.max(0, t * SIZE + (y + 0.5) * h - 0.5)), y0 = Math.min(SIZE - 2, fy | 0), dy = fy - y0
    for (let x = 0; x < n; x++) {
      const fx = Math.min(SIZE - 1, Math.max(0, l * SIZE + (x + 0.5) * w - 0.5)), x0 = Math.min(SIZE - 2, fx | 0), dx = fx - x0, p = y0 * SIZE + x0
      sum += out[i++] = (grey[p] * (1 - dx) + grey[p + 1] * dx) * (1 - dy) + (grey[p + SIZE] * (1 - dx) + grey[p + SIZE + 1] * dx) * dy
    }
  }
  const mean = sum / out.length
  let long = 0
  for (i = 0; i < out.length; i++) { out[i] -= mean; long += out[i] * out[i] }
  long = Math.sqrt(long)
  // One plain colour is like nothing, not like every other plain picture.
  if (long < n * 2) return out.fill(0)
  for (i = 0; i < out.length; i++) out[i] /= long
  return out
}
const alike = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }

const WHOLE: Box = [0, 0, 0, 0], ROUGH = 16, STEPS = [0, CUT / 2, CUT]
const STARTS: Box[] = STEPS.flatMap(l => STEPS.flatMap(t => STEPS.flatMap(r => STEPS.map((b): Box => [l, t, r, b]))))
/** What a photo needs for many comparisons, worked out once. */
export const ready = (grey: ArrayLike<number>) => ({ grey, rough: part(grey, WHOLE, ROUGH, new Float32Array(ROUGH ** 2)), fine: part(grey, WHOLE, SIZE, new Float32Array(SIZE ** 2)), cuts: STARTS.map(s => part(grey, s, ROUGH, new Float32Array(ROUGH ** 2))) })
export type Ready = ReturnType<typeof ready>

/** How well "small" fits as a part of "big", up to 1. Stops early when it is not even roughly alike. */
function fits(big: Ready, small: Ready) {
  let best = -1, box = WHOLE
  big.cuts.forEach((c, i) => { const s = alike(c, small.rough); if (s > best) { best = s; box = STARTS[i] } })
  if (best < 0.7) return best
  const dots = new Float32Array(SIZE ** 2), at = (b: Box) => alike(part(big.grey, b, SIZE, dots), small.fine)
  best = at(box)
  for (let step = CUT / 4; step > 0.004; step /= 2) for (let better = true; better;) {
    better = false
    for (let i = 0; i < 4; i++) for (const d of [-step, step]) {
      const next = [...box] as Box
      next[i] = Math.min(CUT, Math.max(0, next[i] + d))
      const s = at(next)
      if (s > best + 1e-4) { best = s; box = next; better = true }
    }
  }
  return best
}
export const likeness = (a: Ready, b: Ready) => Math.max(fits(a, b), fits(b, a))
