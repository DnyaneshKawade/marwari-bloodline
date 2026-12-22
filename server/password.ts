import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((yes, no) =>
  scrypt(pw.normalize('NFKC'), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => e ? no(e) : yes(k)))

export async function hashPassword(pw: string) {
  const salt = randomBytes(16)
  return salt.toString('hex') + ':' + (await derive(pw, salt)).toString('hex')
}
export async function checkPassword(pw: string, stored: string) {
  const [salt, key] = stored.split(':').map(x => Buffer.from(x, 'hex'))
  return timingSafeEqual(await derive(pw, salt), key)
}
/** An email address in one spelling, or '' when it is not one. */
export function cleanEmail(s: string) {
  const e = s.trim().toLowerCase()
  return e.length <= 120 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(e) ? e : ''
}
/** Indian mobile number as 10 digits, or '' when it is not one. */
export function cleanPhone(s: string) {
  const d = s.replace(/\D/g, '').replace(/^(?:0091|91(?=\d{10}$)|0)/, '')
  return /^[6-9]\d{9}$/.test(d) ? d : ''
}
