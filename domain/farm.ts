import { later } from './language.ts'
/** The parts of a farm page that help a stranger trust it, in the order they matter most. */
export const farmSteps = (p: { photo: string | null; about: string; state: string; contact: string | null; farm: string }) => [
  { name: later('Photo'), done: !!p.photo }, { name: later('A few lines about you'), done: p.about.length >= 40 }, { name: later('Your location'), done: !!p.state },
  { name: later('Contact number'), done: !!p.contact }, { name: later('Farm name'), done: !!p.farm },
]
