import 'server-only'
import { encode } from 'uqr'

/** The dark squares of a QR code as one SVG path, on a field of size × size with the empty border that scanners need. */
export function qrPath(text: string) {
  const { data, size } = encode(text, { border: 3, ecc: 'M' })
  return { size, path: data.flatMap((row, y) => row.flatMap((on, x) => on ? [`M${x} ${y}h1v1h-1z`] : [])).join('') }
}
