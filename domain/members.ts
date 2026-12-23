/** How admin looks for a member. Knows no database. */
export type MemberSearch = { q: string; status: string; district: string; page: number }
export const STATUS: Record<string, string> = { new: 'Waiting', active: 'Approved', blocked: 'Blocked' }

/** A phone number may be typed in part, with spaces or +91. Everything else is a list of words that must all be found. */
export function readQuery(q: string): { phone: string } | { words: string[] } {
  const digits = q.replace(/\D/g, '')
  if (digits.length >= 3 && /^[\d\s+()-]+$/.test(q)) return { phone: digits.length > 10 ? digits.slice(-10) : digits }
  return { words: q.split(/[\s,]+/).filter(Boolean).slice(0, 6) }
}
/** The reason stands inside a sentence that ends with a dot. */
export const cleanReason = (s: string) => s.replace(/[\s.]+$/, '')
