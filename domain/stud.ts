import { MIN_STALLION_DAYS, ageOn, today, type Birth } from './breeding.ts'

export const MAX_FEE = 100_000_000
/** Only a grown stallion can stand at stud. An unknown birth date does not stop it. */
export function canStand(h: Birth & { sex: string; gelding: boolean; late?: boolean }) {
  const age = ageOn(h, today())
  return h.sex === 'male' && !h.gelding && !h.late && (age === null || age >= MIN_STALLION_DAYS)
}
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
/** Reads "25,000", "₹ 25000" or "Rs. 25000/-". null = left empty, NaN = not an amount. */
export function readFee(s: string) {
  const d = s.replace(/^\s*(?:₹|rs\.?|inr)/i, '').replace(/\/-\s*$/, '').replace(/[\s,]/g, '')
  if (!d) return null
  return /^\d{1,9}$/.test(d) && +d > 0 && +d <= MAX_FEE ? +d : NaN
}
