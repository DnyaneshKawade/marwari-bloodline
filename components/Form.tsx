'use client'
import { startTransition, useActionState, type ReactNode } from 'react'
import type { State } from '@/server/form'
import { useT } from './Language'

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
  const t = useT(), [state, send, busy] = useActionState(async (s: State, f: FormData) => {
    // A lost connection must not lose the form. Redirects carry a digest and are passed on.
    try { return await action(s, f) } catch (e) { if ((e as { digest?: string }).digest) throw e; return { error: t('No connection. Your details are still here. Try again when you are online.') } }
  }, {})
  return <form className={className} aria-busy={busy} action={send} onSubmit={e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
    startTransition(async () => {
      for (const [k, v] of Array.from(f)) if (v instanceof File) f.set(k, await shrink(v))
      startTransition(() => send(f))
    })
  }}>
    <fieldset disabled={busy} style={{ display: 'contents' }}>{children}</fieldset>
    {state.error ? <p className="err" role="alert">{state.error}</p> : state.ok ? <p className="ok" role="status">{state.ok}</p> : null}
  </form>
}
