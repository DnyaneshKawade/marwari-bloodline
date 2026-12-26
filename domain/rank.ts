/** The order of the home feed and of the photos in Search, for one member. Every rule is here; what goes in is read in server/queries/ranked.ts.
 *  All parts of a score are multiplied, and age only halves it. So the order of two entries never changes by waiting, and going on scrolling never shifts the page. */

/** What a member has done with a horse, or with a farm. */
export type Liked = { id: number; w: number; owner_id: number | null; colour: string; type: string }
export type Parent = { foal_id: number; parent_id: number }
/** Pressed on a post: show less like this. */
export type Less = { horse_id: number; farm_id: number; kind: string }
export const LESS = { /** So long it counts. */ days: 180, farm: 0.5, kind: 0.85 } as const
export type Taste = { /** What is left of a score, by farm and by kind of news. */ lessFarm: Map<number, number>; lessKind: Map<string, number>; /** By farm. */ farms: Map<number, number>; /** By horse. */ horses: Map<number, number>; /** The share of each colour and type among the liked horses, 0 to 1. */ colours: Map<string, number>; types: Map<string, number>; parents: Map<number, number[]> }

/** What each sign is worth. A question for a covering says the most. */
export const ACT = { saved: 3, own: 2, opened: 1, asked: 4 } as const

const add = <K>(m: Map<K, number>, k: K, n: number) => m.set(k, (m.get(k) ?? 0) + n)
/** Many small signs count less and less, so that one habit never decides everything: 0 for none, 1 for three, never above 2. */
const damp = (n: number) => Math.min(2, Math.log2(1 + Math.max(0, n)) / 2)

export function tasteOf(liked: Liked[], asked: { farm_id: number; n: number }[], parents: Parent[], me: number, less: Less[] = []): Taste {
  const t: Taste = { lessFarm: new Map(), lessKind: new Map(), farms: new Map(), horses: new Map(), colours: new Map(), types: new Map(), parents: new Map() }, all = liked.reduce((a, l) => a + l.w, 0) || 1
  for (const l of liked) {
    add(t.horses, l.id, l.w); add(t.colours, l.colour, l.w / all); add(t.types, l.type, l.w / all)
    if (l.owner_id !== null && l.owner_id !== me) add(t.farms, l.owner_id, l.w)
  }
  // Three times at most, so that a farm or a kind of news never disappears by itself.
  const lower = <K>(m: Map<K, number>, k: K, by: number) => m.set(k, Math.max(by ** 3, (m.get(k) ?? 1) * by))
  for (const l of less) { lower(t.lessFarm, l.farm_id, LESS.farm); lower(t.lessKind, l.kind, LESS.kind) }
  for (const a of asked) add(t.farms, a.farm_id, a.n * ACT.asked)
  for (const p of parents) t.parents.set(p.foal_id, [...t.parents.get(p.foal_id) ?? [], p.parent_id])
  return t
}

/** How near each horse is to the liked ones: itself, parent and foal, or a shared parent. */
export function nearTo(t: Taste, ids: number[]): Map<number, number> {
  const byParent = new Map<number, number>()
  for (const [id, w] of t.horses) for (const p of t.parents.get(id) ?? []) add(byParent, p, w)
  return new Map(ids.map(id => {
    const own = t.parents.get(id) ?? [], self = t.horses.get(id) ?? 0
    // The horse itself is one of the foals of its parents, so it is taken out again.
    const near = 1.5 * self + own.reduce((a, p) => a + 1.5 * (t.horses.get(p) ?? 0) + 0.7 * ((byParent.get(p) ?? 0) - self), 0) + 1.5 * (byParent.get(id) ?? 0)
    return [id, damp(near)]
  }))
}

type Known = { id: number; farm_id: number | null; colour: string; type: string }
/** 1 for a horse that nothing speaks for, about 7 for one that everything speaks for. */
const suits = (t: Taste, near: Map<number, number>, h: Known) => (1 + 0.6 * damp(h.farm_id === null ? 0 : t.farms.get(h.farm_id) ?? 0)) * (1 + 0.6 * (near.get(h.id) ?? 0)) * (h.farm_id === null ? 1 : t.lessFarm.get(h.farm_id) ?? 1) * (1 + 0.3 * (t.colours.get(h.colour) ?? 0) + 0.2 * (t.types.get(h.type) ?? 0))

/** Takes the best again and again. penalty: how much is left of a score after what was already taken. The beginning stays the same however much is asked for. */
function takeTurns<X>(all: { x: X; score: number }[], most: number, penalty: (x: X, taken: X[]) => number): X[] {
  const left = [...all].sort((a, b) => b.score - a.score), taken: X[] = []
  while (left.length && taken.length < most) {
    let best = 0, top = -1
    for (let i = 0; i < left.length && left[i].score > top; i++) { const s = left[i].score * penalty(left[i].x, taken); if (s > top) { top = s; best = i } }
    taken.push(left.splice(best, 1)[0].x)
  }
  return taken
}

export const FEED = {
  /** So many of the latest entries take part, at most so many of one farm. */ read: 200, ofFarm: 100,
  /** After so many days news counts half. */ half: 5,
  /** Rare and proud news first. A mere new entry of an old horse last. */ kind: { show: 3, foal: 3, sired: 2.5, post: 2.5, photo: 2, came: 1.5, stud: 1.5, horse: 1 } as Record<string, number>,
  photo: 1.5, unseen: 2, /** News of a farm in its first month: a new member must be seen to stay. */ newcomer: 1.4, newcomerDays: 30,
  /** One suggested post after so many of followed farms. */ every: 4,
} as const

export type Entry = Known & { kind: string; at: Date; photo: boolean; /** When the owner joined. */ joined: Date }
const DAY = 86_400_000

/** seen: when the visit before this one was. What is newer has not been seen yet. */
export function rankFeed<E extends Entry>(all: E[], t: Taste, seen: Date | null, now: Date, most: number): E[] {
  const near = nearTo(t, all.map(e => e.id))
  const scored = all.map(x => ({ x, score: 2 ** (-(+now - +x.at) / DAY / FEED.half) * (FEED.kind[x.kind] ?? 1) * (t.lessKind.get(x.kind) ?? 1) * (x.photo ? FEED.photo : 1) * suits(t, near, x)
    * (seen && x.at > seen ? FEED.unseen : 1) * (+x.at - +x.joined < FEED.newcomerDays * DAY ? FEED.newcomer : 1) }))
  return takeTurns(scored, most, (x, taken) => {
    const last = taken.slice(-6)
    return last.reduce((a, y, i) => a * (y.farm_id === x.farm_id ? [0.08, 0.3, 0.5, 0.7, 0.8, 0.9][last.length - 1 - i] : 1), 1)
      * (taken.some(y => y.id === x.id) ? 0.3 : 1) * (last.length > 1 && last.slice(-2).every(y => y.kind === x.kind) ? 0.7 : 1)
  })
}

/** Posts of other farms between those of followed farms, never two together. What is left stands after the end. */
export function mix<A, B>(own: A[], other: B[], every = FEED.every): { flow: (A | B)[]; left: B[] } {
  const flow: (A | B)[] = []; let n = 0
  own.forEach((x, i) => { flow.push(x); if ((i + 1) % every === 0 && i + 1 < own.length && n < other.length) flow.push(other[n++]) })
  return { flow, left: other.slice(n) }
}

export const WALL = {
  /** Ten pages are chosen for the member. After them come all others, in the usual order. */ most: 240,
  /** So many horses of each source take part. */ kin: 200, farms: 160, liked: 100, fresh: 120, any: 200,
  /** Members that must have opened a horse before it counts as popular, so that nobody is told by it. */ members: 2,
} as const

export type Shown = Known & { /** Members who opened it in the last days. */ opened: number; /** Days since it was added. */ age: number; dna: boolean; /** Verified parents, 0 to 2. */ parents: number; won: boolean; /** This member opened or saved it before, so others come first. */ seen: boolean; /** 0 to 1, another number each day. */ luck: number }

/** Horses with a photo for the wall in Search. */
export function rankWall<H extends Shown>(all: H[], t: Taste): H[] {
  const near = nearTo(t, all.map(h => h.id))
  const scored = all.map(x => ({ x, score: suits(t, near, x) * (1 + 0.4 * (x.opened >= WALL.members ? damp(x.opened) : 0)) * (1 + 0.6 * 2 ** (-x.age / 14))
    * (1 + 0.1 * x.parents + (x.dna ? 0.15 : 0) + (x.won ? 0.2 : 0)) * (x.seen ? 0.4 : 1) * (0.6 + 0.8 * x.luck) }))
  return takeTurns(scored, WALL.most, (x, taken) => {
    const last = taken.slice(-6)
    return last.reduce((a, y) => a * (x.farm_id !== null && y.farm_id === x.farm_id ? 0.5 : 1), 1) * (last.length > 1 && last.slice(-2).every(y => y.colour === x.colour) ? 0.8 : 1)
  })
}
