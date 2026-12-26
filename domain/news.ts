import { days } from './breeding.ts'
import { later } from './language.ts'

/** What can be new at a farm. */
export type NewsKind = 'horse' | 'foal' | 'came' | 'sired' | 'show' | 'photo' | 'stud' | 'post'
/** How far back the page looks, in days, and how many entries it shows. */
export const NEWS = { days: 180, most: 40 }
/** Posts of farms that are not followed: how many show, how many of one farm take part, from how many farms, how many farms whose horses the member liked, and how many of the latest entries are read to find the others. */
export const SUGGESTED = { most: 15, each: 2, farms: 24, known: 10, read: 1000 }

export const NEWS_SAYS: Record<NewsKind, string> = {
  horse: later('New horse: {name}'), foal: later('{name} is born'), came: later('{name} has come to this farm'), sired: later('New foal of {parent}: {name}'),
  show: later('Show result of {name}: {show}'), photo: later('New photo of {name}'), stud: later('{name} is available for stud service'), post: later('Update on {name}'),
}
/** The kind of news in a word or two, above a post. */
export const NEWS_IS: Record<NewsKind, string> = { horse: later('New horse'), foal: later('New foal'), came: later('New horse'), sired: later('New foal'), show: later('Show result'), photo: later('New photo'), stud: 'For stud service', post: later('News') }
export const isNews = (x: unknown): x is NewsKind => typeof x === 'string' && Object.hasOwn(NEWS_IS, x)
/** A horse that was added within about a year of its birth is news as a foal, an older one as a horse. */
export const addedAs = (born: string | null, yearOnly: boolean, added: string): NewsKind => born && !yearOnly && days(born, added) < 400 ? 'foal' : 'horse'
