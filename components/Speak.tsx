'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'

type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }>> }
type Listener = { lang: string; interimResults: boolean; onresult: (e: Heard) => void; onerror: (e: { error: string }) => void; onend: () => void; start: () => void; abort: () => void }
const listenerOf = () => { const w = window as unknown as Record<string, (new () => Listener) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition }

/** Written as if it were typed, so that the box and whoever listens to it need not know of the voice. */
function write(box: HTMLInputElement | HTMLTextAreaElement, text: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), 'value')!.set!.call(box, box.maxLength > 0 ? text.slice(0, box.maxLength) : text)
  box.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A microphone for the box that stands beside it in the same .speakable. The words are only written, never sent, because speech is often misheard. It shows only where the browser can listen. names: for a search, where English letters fit the names in the studbook best. */
export function Speak({ names }: { names?: boolean }) {
  const t = useT(), [can, setCan] = useState(false), [on, setOn] = useState(false), [problem, setProblem] = useState(''), button = useRef<HTMLButtonElement>(null), ear = useRef<Listener | null>(null)
  useEffect(() => { setCan(!!listenerOf()); return () => ear.current?.abort() }, [])
  useEffect(() => { if (!problem) return; const x = setTimeout(() => setProblem(''), 5000); return () => clearTimeout(x) }, [problem])
  if (!can) return null
  const listen = () => {
    if (on) return ear.current?.abort()
    const box = button.current?.closest('.speakable')?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]),textarea'), Ear = listenerOf()
    if (!box || !Ear) return
    const l = new Ear(), before = names || !box.value.trim() ? '' : box.value.trimEnd() + ' '
    l.lang = names ? 'en-IN' : document.documentElement.lang + '-IN'; l.interimResults = true
    l.onresult = e => write(box, before + Array.from(e.results, r => r[0].transcript).join('').trim())
    l.onerror = e => { if (e.error !== 'aborted') setProblem(e.error === 'not-allowed' ? t('Allow the microphone in your browser, or type.') : t('That was not heard. Try again, or type.')) }
    l.onend = () => { setOn(false); ear.current = null; box.focus() }
    ear.current = l; setProblem('')
    try { l.start(); setOn(true) } catch { setProblem(t('That was not heard. Try again, or type.')) }
  }
  return <><button ref={button} type="button" className={'mic' + (on ? ' on' : '')} aria-pressed={on} aria-label={t('Speak')} onClick={listen}><Icon name="mic" size={24} />{names ? null : t('Speak')}</button>
    {on || problem ? <p className="waiting" role="status">{on ? <i aria-hidden="true" /> : null}{on ? t('Listening. Speak now.') : problem}</p> : null}</>
}
