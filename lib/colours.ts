/** Coat colours: the name breeders use, then the English one where it differs. The ground sits behind a horse without a photo. */
export const COLOURS = [
  { id: 'bay', name: 'Kumed', en: 'Bay', ground: '#e9c583' },
  { id: 'chestnut', name: 'Mahua', en: 'Chestnut', ground: '#ecd6a4' },
  { id: 'piebald', name: 'Ablak', en: 'Black and white', ground: '#c9774a' },
  { id: 'skewbald', name: 'Lal ablak', en: 'Red and white', ground: '#dba55e' },
  { id: 'grey', name: 'Nila', en: 'Grey', ground: '#8c3b2e' },
  { id: 'sanjab', name: 'Sanjab', en: 'Ablak turning grey', ground: '#a9552f' },
  { id: 'chamba', name: 'Chamba', en: 'White legs, belly patch, bald face', ground: '#e9c583' },
  { id: 'white', name: 'Nukra', en: 'White', ground: '#8c2f2a' },
  { id: 'dark-bay', name: 'Dark bay', en: '', ground: '#e3b98a' },
  { id: 'brown', name: 'Dark brown', en: '', ground: '#e8cf9f' },
  { id: 'black', name: 'Black', en: '', ground: '#d9a35f' },
  { id: 'flea-bitten', name: 'Flea-bitten grey', en: '', ground: '#6f7440' },
  { id: 'palomino', name: 'Palomino', en: '', ground: '#7a2b2b' },
  { id: 'dun', name: 'Dun', en: '', ground: '#7f3a2b' },
  { id: 'other', name: 'Other', en: 'Type the colour', ground: '#ead9b8' },
] as const
/** For a parent whose colour nobody told us. Not offered for the horse itself. */
export const UNKNOWN = 'unknown'
export const groundOf = (id: string) => COLOURS.find(c => c.id === id)?.ground ?? '#ead9b8'
export function colourName(id: string, typed: string) {
  const c = COLOURS.find(x => x.id === id)
  if (!c) return 'Not known'
  return c.id === 'other' ? typed : c.en ? `${c.name} (${c.en.toLowerCase()})` : c.name
}
/** The model horse, painted by art/coats.py. Raise the number when the paintings change, because browsers keep them for a year. */
export const coatUrl = (id: string, size: '' | '-s' | '-head' = '') => `/coat/${COLOURS.some(c => c.id === id) ? id : 'other'}${size}.webp?1`
