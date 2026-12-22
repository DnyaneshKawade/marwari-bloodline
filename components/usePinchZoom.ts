'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export const MOST = 2.5

type Spot = { x: number; y: number }

/**
 * Zoom of a box that scrolls: two fingers, ctrl + wheel (a touchpad pinch), or zoomTo() for buttons.
 * The spot between the fingers stays where it is. The box's child must grow with the returned zoom.
 */
export function usePinchZoom(least: number) {
  const box = useRef<HTMLDivElement>(null), [zoom, setZoom] = useState(1)
  const now = useRef(1), spot = useRef<Spot & { left: number; top: number } | null>(null)

  const zoomTo = useCallback((to: number, min = least, at?: Spot) => {
    const el = box.current, next = Math.min(MOST, Math.max(min, to))
    if (!el || next === now.current) return
    const inside = el.firstElementChild!.getBoundingClientRect(), outer = el.getBoundingClientRect()
    const left = at?.x ?? outer.left + outer.width / 2, top = at?.y ?? inside.top
    spot.current = { x: (left - inside.left) / inside.width, y: (top - inside.top) / inside.height, left, top }
    now.current = next
    setZoom(next)
  }, [least])

  // Before the new size is painted, scroll so that the same spot is under the fingers again.
  useLayoutEffect(() => {
    const el = box.current, s = spot.current
    if (!el || !s) return
    spot.current = null
    const inside = el.firstElementChild!.getBoundingClientRect()
    el.scrollLeft += inside.left + s.x * inside.width - s.left
    window.scrollBy({ top: inside.top + s.y * inside.height - s.top, behavior: 'instant' })
  }, [zoom])

  useEffect(() => {
    const el = box.current!, off = new AbortController(), signal = off.signal
    let from = 0, start = 1
    const apart = ([a, b]: TouchList) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    const lift = (e: TouchEvent) => { if (e.touches.length < 2) from = 0 }
    el.addEventListener('touchstart', e => { if (e.touches.length === 2) { from = apart(e.touches); start = now.current } }, { passive: true, signal })
    el.addEventListener('touchmove', e => {
      if (e.touches.length !== 2 || !from) return
      e.preventDefault()
      const [a, b] = e.touches
      zoomTo(start * apart(e.touches) / from, undefined, { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 })
    }, { passive: false, signal })
    el.addEventListener('touchend', lift, { signal })
    el.addEventListener('touchcancel', lift, { signal })
    el.addEventListener('wheel', e => {
      if (!e.ctrlKey) return
      e.preventDefault()
      zoomTo(now.current * Math.exp(-e.deltaY / 200), undefined, { x: e.clientX, y: e.clientY })
    }, { passive: false, signal })
    return () => off.abort()
  }, [zoomTo])

  return { box, zoom, zoomTo }
}
