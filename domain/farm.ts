/** The parts of a farm page that help a stranger trust it, in the order they matter most. */
export const farmSteps = (p: { photo: string | null; about: string; place_id: number | null; contact: string | null; farm: string }) => [
  { name: 'a photo', done: !!p.photo }, { name: 'a few lines about you', done: p.about.length >= 40 }, { name: 'your village', done: !!p.place_id },
  { name: 'a contact number', done: !!p.contact }, { name: 'the farm name', done: !!p.farm },
]
