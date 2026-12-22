/** Coat colours: the name breeders use, then the English one where it differs. */
export const COLOURS = [
  { id: 'bay', name: 'Kumed', en: 'Bay' },
  { id: 'chestnut', name: 'Mahua', en: 'Chestnut' },
  { id: 'piebald', name: 'Ablak', en: 'Black and white' },
  { id: 'skewbald', name: 'Lal ablak', en: 'Red and white' },
  { id: 'grey', name: 'Nila', en: 'Grey' },
  { id: 'sanjab', name: 'Sanjab', en: 'Ablak turning grey' },
  { id: 'chamba', name: 'Chamba', en: 'White legs, belly patch, bald face' },
  { id: 'white', name: 'Nukra', en: 'White' },
  { id: 'dark-bay', name: 'Dark bay', en: '' },
  { id: 'brown', name: 'Dark brown', en: '' },
  { id: 'black', name: 'Black', en: '' },
  { id: 'flea-bitten', name: 'Flea-bitten grey', en: '' },
  { id: 'palomino', name: 'Palomino', en: '' },
  { id: 'dun', name: 'Dun', en: '' },
  { id: 'other', name: 'Other', en: 'Type the colour' },
] as const
/** For a parent whose colour nobody told us. Not offered for the horse itself. */
export const UNKNOWN = 'unknown'
export function colourName(id: string, typed: string) {
  const c = COLOURS.find(x => x.id === id)
  if (!c) return 'Not known'
  return c.id === 'other' ? typed : c.en ? `${c.name} (${c.en.toLowerCase()})` : c.name
}
/** The model horse, painted by art/coats.py. Raise the number when the paintings change, because browsers keep them for a year. */
export const coatUrl = (id: string, size: '' | '-s' | '-head' = '') => `/coat/${COLOURS.some(c => c.id === id) ? id : 'other'}${size}.webp?1`
