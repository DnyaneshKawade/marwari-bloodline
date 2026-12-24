import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { pushKey } from './notify'

/** The code in a link that a member shares. Horses are numbered 1, 2, 3, so without it anybody could count through the whole studbook. The site's own private key signs it, so nothing has to be kept or set up. */
export const shareCode = async (id: number) => createHmac('sha256', (await pushKey()).privateKey).update('share horse ' + id).digest('base64url').slice(0, 12)

export const isShared = async (id: number, given: unknown) => {
  if (typeof given !== 'string') return false
  const a = Buffer.from(given), b = Buffer.from(await shareCode(id))
  return a.length === b.length && timingSafeEqual(a, b)
}
export const horsePath = (id: number, code = '') => `/horse/${id}${code && '?s=' + code}`
