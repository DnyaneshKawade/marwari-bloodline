'use client'
import { useEffect, useRef, useState } from 'react'
import type { T } from '@/domain/language'
import type { Point } from '@/domain/places'
import { useT } from './Language'

export type Pin = Point & { name: string; items: { href: string; label: string }[] }
type Library = typeof import('maplibre-gl')
const STYLE = 'https://tiles.openfreemap.org/styles/positron', FILES = '/map/maplibre-gl'

function styles() {
  if (document.querySelector(`link[href="${FILES}.css"]`)) return
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FILES + '.css' }))
}
/** What opens when a pin is pressed. Built as elements, never as HTML, because members type the names. */
function popup(pin: Pin, t: T) {
  const box = document.createElement('div'), title = document.createElement('b'), list = document.createElement('ul')
  title.textContent = pin.name
  for (const i of pin.items.slice(0, 6)) { const li = document.createElement('li'), a = document.createElement('a'); a.href = i.href; a.textContent = i.label; li.append(a); list.append(li) }
  box.append(title, list)
  if (pin.items.length > 6) { const more = document.createElement('p'); more.textContent = t('And {n} more in the list below', { n: pin.items.length - 6 }); box.append(more) }
  return box
}
/** Loads only after the button is pressed: the map is much heavier than the rest of the site, and the list works without it. */
export function PlaceMap({ at, km, pins }: { at: Point; km: number; pins: Pin[] }) {
  const t = useT(), box = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  useEffect(() => {
    if (!open || !box.current) return
    let map: import('maplibre-gl').Map | undefined, left = false
    const holder = box.current
    setState('loading'); styles()
    import(/* turbopackIgnore: true */ `${FILES}.mjs`).then((lib: Library) => {
      if (left) return
      const dLat = km / 111, dLng = dLat / Math.cos((at.lat * Math.PI) / 180)
      map = new lib.Map({ container: holder, style: STYLE, bounds: [[at.lng - dLng, at.lat - dLat], [at.lng + dLng, at.lat + dLat]], cooperativeGestures: true })
      map.addControl(new lib.NavigationControl({ showCompass: false }))
      const here = Object.assign(document.createElement('div'), { className: 'here' })
      new lib.Marker({ element: here }).setLngLat([at.lng, at.lat]).addTo(map)
      for (const p of pins) {
        const el = Object.assign(document.createElement('button'), { type: 'button', className: 'mappin', textContent: String(p.items.length) })
        el.setAttribute('aria-label', `${p.name}: ${p.items.length}`)
        new lib.Marker({ element: el }).setLngLat([p.lng, p.lat]).setPopup(new lib.Popup({ offset: 20, maxWidth: '260px' }).setDOMContent(popup(p, t))).addTo(map)
      }
      map.once('load', () => setState('ready'))
      map.on('error', () => setState(s => s === 'ready' ? s : 'failed'))
    }).catch(() => setState('failed'))
    return () => { left = true; map?.remove() }
  }, [open, at, km, pins, t])
  if (!open) return <div><button type="button" className="quiet" onClick={() => setOpen(true)}>{t('Show on a map')}</button></div>
  return <div className="mapbox"><div ref={box} className="map" role="region" aria-label={t('Map of the results')} />{state === 'ready' ? null : <p role="status">{t(state === 'loading' ? 'Opening the map' : 'The map could not be opened. The list below has the same results.')}</p>}</div>
}
