import { coatUrl, groundOf } from '@/lib/colours'

type Pic = { name: string; photo: string | null; colour: string }
/** The horse's photo, or the painted model horse in its own coat colour. */
export function Portrait({ h, big, thumb, eager }: { h: Pic; big?: boolean; thumb?: boolean; eager?: boolean }) {
  const load = { loading: eager ? 'eager' : 'lazy', fetchPriority: eager ? 'high' : undefined, decoding: 'async' } as const
  /* eslint-disable @next/next/no-img-element */
  if (h.photo) return <img src={`/file/${h.photo}${big ? '' : '?small'}`} srcSet={big ? `/file/${h.photo}?small 640w, /file/${h.photo} 1600w` : undefined} sizes={big ? '(min-width: 900px) 55vw, 100vw' : undefined} alt={`Photo of ${h.name}`} {...load} />
  return <img src={coatUrl(h.colour, thumb ? '-head' : big ? '' : '-s')} className={thumb ? undefined : 'model'} style={{ background: groundOf(h.colour) }} alt={h.name && `Painting. No photo of ${h.name} yet`} {...load} />
}
