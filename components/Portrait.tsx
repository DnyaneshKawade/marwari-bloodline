import { COLOURS } from '@/lib/colours'

type Pic = { name: string; photo: string | null; colour: string }
/** The horse's photo, or a drawing in its own coat colour. */
export function Portrait({ h, big, eager }: { h: Pic; big?: boolean; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (h.photo) return <img src={`/file/${h.photo}${big ? '' : '?small'}`} srcSet={big ? `/file/${h.photo}?small 640w, /file/${h.photo} 1600w` : undefined} sizes={big ? '(min-width: 900px) 55vw, 100vw' : undefined} alt={`Photo of ${h.name}`} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
  const [a, b, m, g] = (COLOURS.find(c => c.id === h.colour) ?? COLOURS[0]).c
  return <svg viewBox="0 0 200 160" role="img" aria-label={`Drawing. No photo of ${h.name} yet`} preserveAspectRatio="xMidYMid slice"><path fill={g} d="M0 0h200v160H0z"/><path fill={b} d="M133 40C150 34 155 16 137 7c4 11 0 21-9 30z"/><path fill={a} d="M200 160V78C184 52 162 38 138 35c-16-1-28 7-38 22-13 20-32 33-49 46-11 8-12 20-4 26 7 5 16 3 24-1 14-6 26-7 38-13 8 10 9 26 3 45z"/><path fill={b} d="M200 160v-46c-22 4-46-2-62-22 2 16-6 24-29 23 8 10 9 26 3 45z"/><path fill={a} d="M118 44C104 30 110 12 128 6c-3 11 3 20 6 32z"/><path fill={b} d="M121 38c-6-10-2-19 4-25-1 9 2 16 4 23z"/><path fill="#fff" d="M106 50c-10 21-30 38-50 52l5 4c22-13 41-31 50-51z"/><path fill={m} d="M134 34c24-3 50 14 66 38v44c-6-26-22-46-42-58 2 10 0 16-4 22-2-16-10-24-22-28-3 6-8 10-14 11 4-8 6-18 16-29z"/><ellipse cx="110" cy="72" rx="6" ry="5" fill="#150d0c"/><circle cx="108" cy="70" r="1.6" fill="#fff"/><path d="M52 113c4-4 8-3 9 1" stroke="#150d0c" strokeWidth="3.5" fill="none" strokeLinecap="round"/><path d="M48 126c8 0 15-2 22-7" stroke="#150d0c" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".6"/></svg>
}
