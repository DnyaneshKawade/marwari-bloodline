/** Coat colours: the name breeders use, then the English one where it differs. The ground sits behind a horse without a photo. */
export const COLOURS = [
  { id: 'bay', name: 'Kumed', en: 'Bay', ground: '#e8b48c' },
  { id: 'chestnut', name: 'Mahua', en: 'Chestnut', ground: '#f2cfa8' },
  { id: 'piebald', name: 'Ablak', en: 'Black and white', ground: '#a9b8b0' },
  { id: 'skewbald', name: 'Lal ablak', en: 'Red and white', ground: '#8fa3a0' },
  { id: 'grey', name: 'Nila', en: 'Grey', ground: '#54445c' },
  { id: 'sanjab', name: 'Sanjab', en: 'Ablak turning grey', ground: '#6b4a3a' },
  { id: 'dun', name: 'Chamba', en: 'Dun', ground: '#6b4a3a' },
  { id: 'white', name: 'Nukra', en: 'White', ground: '#7a3a52' },
  { id: 'dark-bay', name: 'Dark bay', en: '', ground: '#d9a08a' },
  { id: 'brown', name: 'Dark brown', en: '', ground: '#cdb39c' },
  { id: 'black', name: 'Black', en: '', ground: '#b9b2c4' },
  { id: 'flea-bitten', name: 'Flea-bitten grey', en: '', ground: '#5b5348' },
  { id: 'palomino', name: 'Palomino', en: '', ground: '#5a2f3c' },
  { id: 'other', name: 'Other', en: 'Type the colour', ground: '#d9cfdd' },
] as const
/** For a parent whose colour nobody told us. Not offered for the horse itself. */
export const UNKNOWN = 'unknown'
export const groundOf = (id: string) => COLOURS.find(c => c.id === id)?.ground ?? '#d9cfdd'
export function colourName(id: string, typed: string) {
  const c = COLOURS.find(x => x.id === id)
  if (!c) return 'Not known'
  return c.id === 'other' ? typed : c.en ? `${c.name} (${c.en.toLowerCase()})` : c.name
}
/** Change the number when the drawing changes, because browsers keep it for a year. */
export const coatUrl = (id: string, head = false) => `/coat/${id}${head ? '-head' : ''}.svg?1`
