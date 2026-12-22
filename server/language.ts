import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { isLanguage, translator, type Language, type Words } from '../domain/language'

const load: Record<Exclude<Language, 'en'>, () => Promise<{ default: Words }>> = {
  hi: () => import('../languages/hi.json'), pa: () => import('../languages/pa.json'), gu: () => import('../languages/gu.json'), ta: () => import('../languages/ta.json'),
  te: () => import('../languages/te.json'), kn: () => import('../languages/kn.json'), ml: () => import('../languages/ml.json'),
}
/** The language this visitor chose, with its words. Read once for each page. */
export const getWords = cache(async (): Promise<{ language: Language; words: Words }> => {
  const chosen = (await cookies()).get('language')?.value
  return isLanguage(chosen) && chosen !== 'en' ? { language: chosen, words: (await load[chosen]()).default } : { language: 'en', words: {} }
})
export const getT = async () => translator((await getWords()).words)
