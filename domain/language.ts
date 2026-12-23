import { COLOURS } from './colours.ts'

/** Languages of the site, each by the name its readers use. */
export const LANGUAGES = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', pa: 'ਪੰਜਾਬੀ', gu: 'ગુજરાતી', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം' } as const
export type Language = keyof typeof LANGUAGES
export const isLanguage = (s: string | undefined): s is Language => !!s && Object.hasOwn(LANGUAGES, s)

/** The English sentence is the key. A sentence that has no translation yet is shown in English. */
export type Words = Record<string, string>
/** Marks a sentence that is written in one place and translated in another, so that the test for missing words finds it. */
export const later = (english: string) => english
export type T = (english: string, values?: Record<string, string | number>) => string
export const translator = (words: Words): T => (english, values) => {
  const s = Object.hasOwn(words, english) ? words[english] : english
  return values ? s.replace(/\{(\w+)\}/g, (all, k: string) => Object.hasOwn(values, k) ? String(values[k]) : all) : s
}
/** English adds the English colour after the breeders' word. Other languages only need the word. */
export function colourIn(t: T, id: string, typed: string) {
  const c = COLOURS.find(x => x.id === id)
  if (!c) return t('Not known')
  if (c.id === 'other') return typed
  return c.en && t(c.name) === c.name ? `${c.name} (${c.en.toLowerCase()})` : t(c.name)
}
