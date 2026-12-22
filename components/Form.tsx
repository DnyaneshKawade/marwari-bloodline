'use client'
import { startTransition, useActionState, type ReactNode } from 'react'
import type { State } from '@/lib/actions'

/** Makes phone photos small before sending. Files the browser cannot open go as they are. */
async function shrink(file: File) {
  if (!file.type.startsWith('image/') || file.size < 400_000) return file
  try {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = img.width * k; c.height = img.height * k
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85))
    return b ? new File([b], 'photo.jpg', { type: 'image/jpeg' }) : file
  } catch { return file }
}

/** A form that keeps what was typed when the server answers with a problem. */
export function Form({ action, children, className }: { action: (s: State, f: FormData) => Promise<State>; children: ReactNode; className?: string }) {
  const [state, send, busy] = useActionState(action, {})
  return <form className={className} action={send} onSubmit={e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
    startTransition(async () => {
      for (const [k, v] of [...f]) if (v instanceof File) f.set(k, await shrink(v))
      startTransition(() => send(f))
    })
  }}>
    <fieldset disabled={busy} style={{ display: 'contents' }}>{children}</fieldset>
    {state.error ? <p className="err" role="alert">{state.error}</p> : state.ok ? <p className="ok" role="status">{state.ok}</p> : null}
  </form>
}
