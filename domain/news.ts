import { days } from './breeding.ts'
import { later } from './language.ts'

/** What can be new at a farm. */
export type NewsKind = 'horse' | 'foal' | 'came' | 'sired' | 'show' | 'photo' | 'stud' | 'post'
/** How far back the page looks, in days, and how many entries it shows. */
export const NEWS = { days: 180, most: 40 }

export const NEWS_SAYS: Record<NewsKind, string> = {
  horse: later('New horse: {name}'), foal: later('New foal: {name}'), came: later('{name} has come to this farm'), sired: later('New foal of {parent}: {name}'),
  show: later('Show result of {name}: {show}'), photo: later('New photo of {name}'), stud: later('{name} is available for stud service'), post: later('Update on {name}'),
}
/** A horse that was added within about a year of its birth is news as a foal, an older one as a horse. */
export const addedAs = (born: string | null, yearOnly: boolean, added: string): NewsKind => born && !yearOnly && days(born, added) < 400 ? 'foal' : 'horse'
