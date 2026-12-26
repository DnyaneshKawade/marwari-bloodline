import 'server-only'
import { cache } from 'react'
import { kind, today } from '../../domain/breeding'
import { SUGGESTED, addedAs } from '../../domain/news'
import { ACT, FEED, LESS, WALL, rankFeed, rankWall, tasteOf, type Entry, type Less, type Liked, type Parent, type Shown } from '../../domain/rank'
import { db } from '../db'
import { entries, livelyFarms, newsOf, type News, type Noted } from './news'

type Birth = { born: string | null; born_year_only: boolean; sex: string; gelding: boolean }
/** From so many liked horses the taste is read. */
const LIKED = 150
/** Midnight in India. What was opened or saved today counts only tomorrow, so that the order stays while a member goes on and comes back. */
const start = () => db()`(${today()}::date::timestamp at time zone 'Asia/Kolkata')`
const opened = () => db()`case when o.kind = 'horse' then o.what::int end`

/** What this member saved, owns, opened and asked for. look: admin sees the site as this member and must not learn what they opened. */
const signs = cache(async (me: number, look: boolean) => {
  const sql = db()
  const [liked, asked, less] = await Promise.all([
    sql<(Birth & Omit<Liked, 'type'>)[]>`select h.id, x.w, h.owner_id, h.colour, h.born, h.born_year_only, h.sex, h.gelding from (select id, sum(w)::int as w from (
        select horse_id as id, ${ACT.saved}::int as w from saved_horses where person_id = ${me} and at < ${start()}
        union all (select id, ${ACT.own}::int from horses where owner_id = ${me} order by id desc limit ${LIKED})
        union all select distinct ${opened()}, ${ACT.opened}::int from opened o where o.kind = 'horse' and o.tapped and o.who = ${look ? '' : 'm' + me} and o.day < ${today()}) a group by id) x
      join horses h on h.id = x.id where h.hold is null order by x.w desc, h.id desc`,
    sql<{ farm_id: number; n: number }[]>`select h.owner_id as farm_id, count(*)::int as n from covering_requests c join horses h on h.id = c.stallion_id where c.by_id = ${me} and h.owner_id <> ${me} and c.created_at < ${start()} group by 1`,
    look ? [] : sql<(Less & { old: boolean })[]>`select horse_id, farm_id, kind, at < ${start()} as old from show_less where person_id = ${me} and at > now() - make_interval(days => ${LESS.days})`,
  ])
  return { liked: liked.slice(0, LIKED).map(l => ({ ...l, type: kind(l) })), known: new Set(liked.map(l => l.id)), asked, less: less.filter(l => l.old), hidden: new Set(less.map(l => l.horse_id)) }
})
async function taste(me: number, look: boolean, ids: number[]) {
  const { liked, asked, less } = await signs(me, look), all = [...new Set([...ids, ...liked.map(l => l.id)])]
  const parents = all.length ? await db()<Parent[]>`select foal_id, parent_id from parentage where foal_id = any(${all}) and status <> 'rejected'` : []
  return tasteOf(liked, asked, [...parents], me, less)
}

type Light = Noted & Birth & Entry
/** The latest entries, with only what the order needs. The words and pictures are read for the chosen ones. */
async function latest(me: number, other: boolean, farms: number[]) {
  const sql = db()
  const rows = await sql<(Light & { on: string })[]>`${entries(other ? livelyFarms(me, farms) : sql`select farm_id from follows where follower_id = ${me}`)}
    select n.kind, n.at, (n.at at time zone 'Asia/Kolkata')::date as on, n.farm_id, n.id, n.photo_id, n.parent, n.show_id, n.post_id, h.has_photo as photo, h.colour, h.born, h.born_year_only, h.sex, h.gelding, p.created_at as joined
    from (select * from (select one.*, row_number() over (partition by farm_id order by at desc) as nth from ${other ? sql`(select distinct on (id) * from news where kind <> 'sired' order by id, at desc)` : sql`news`} one) x where nth <= ${other ? SUGGESTED.each : FEED.ofFarm} order by at desc limit ${FEED.read}) n
    join horses h on h.id = n.id join people p on p.id = n.farm_id`
  return rows.map(r => ({ ...r, kind: r.kind === 'horse' ? addedAs(r.born, r.born_year_only, r.on) : r.kind, type: kind(r) }))
}

/** The home feed: news of followed farms and posts of others, each in the order that suits this member. fresh: followed farms with news of the last week. */
export async function feedFor(me: number, most: number, look: boolean): Promise<{ news: News[]; more: boolean; others: News[]; fresh: Set<number> }> {
  const { liked, less, hidden } = await signs(me, look), farms = [...new Set(liked.flatMap(l => l.owner_id === null || l.owner_id === me ? [] : [l.owner_id]))].slice(0, SUGGESTED.known)
  const [own, other, [visit]] = await Promise.all([latest(me, false, []), latest(me, true, farms), look ? [undefined] : db()<{ seen: Date | null }[]>`select case when visit_at > now() - interval '30 minutes' then visit_before else visit_at end as seen from people where id = ${me}`])
  const t = await taste(me, look, [...own, ...other].map(e => e.id)), now = new Date(), since = visit?.seen ?? null
  // A horse turned down today keeps its turn and is then left out, so that the posts around it stay in their order. A farm that is not followed is not suggested again.
  const old = new Set(less.map(l => l.horse_id)), farther = new Set(less.map(l => l.farm_id)), shown = (e: Light) => !hidden.has(e.id)
  const left = own.filter(e => !old.has(e.id)), turns = rankFeed(left, t, since, now, most), news = turns.filter(shown), others = rankFeed(other.filter(e => !farther.has(e.farm_id!)), t, since, now, SUGGESTED.most).filter(shown), full = await newsOf([...news, ...others])
  return { news: full.slice(0, news.length), others: full.slice(news.length), more: left.length > turns.length, fresh: new Set(own.filter(e => +now - +e.at < 7 * 86_400_000).map(e => e.farm_id!)) }
}
/** A visit ends after half an hour without the home page. Written at most every five minutes. */
export const noteVisit = (me: number) => db()`update people set visit_before = case when visit_at > now() - interval '30 minutes' then visit_before else visit_at end, visit_at = now() where id = ${me} and (visit_at is null or visit_at < now() - interval '5 minutes')`

/** The horses for the wall in Search, the first ten pages. Each source is read through an index and has a limit, so the work stays the same however many horses there are. */
export const wallFor = cache(async (me: number, look: boolean): Promise<{ chosen: number[]; without: number[] }> => {
  const sql = db(), day = today(), { liked, known, hidden } = await signs(me, look), seeds = liked.slice(0, 60).map(l => l.id), farms = [...new Set(liked.flatMap(l => l.owner_id === null ? [] : [l.owner_id]))].slice(0, 40)
  const spread = (from: 'above' | 'below') => sql`(select id from (select id, has_photo from horses where hold is null and md5(id::text) ${from === 'above' ? sql`>=` : sql`<`} md5(${day}) order by md5(id::text) limit ${WALL.any * 10}) s where has_photo limit ${WALL.any})`
  const rows = await sql<(Birth & Omit<Shown, 'type' | 'seen'>)[]>`
    with popular as (select o.what::int as id, count(*)::int as n from opened o where o.kind = 'horse' and o.tapped and o.who like 'm%' and o.day < ${day} and o.day >= ${day}::date - 7 group by o.what having count(*) >= ${WALL.members} order by n desc, 1 limit ${WALL.liked}),
    pool as (select id from popular
      union (select o.foal_id from parentage o join horses k on k.id = o.foal_id and k.has_photo where o.status <> 'rejected' and o.parent_id in (select unnest(${seeds}::int[]) union select parent_id from parentage where foal_id = any(${seeds}) and status <> 'rejected') order by o.foal_id desc limit ${WALL.kin})
      union select parent_id from parentage where foal_id = any(${seeds}) and status <> 'rejected'
      union (select id from horses where has_photo and owner_id in (select farm_id from follows where follower_id = ${me} union select unnest(${farms}::int[])) order by id desc limit ${WALL.farms})
      union (select id from (select id, has_photo from horses where hold is null order by id desc limit ${WALL.fresh * 10}) f where has_photo limit ${WALL.fresh})
      union (${spread('above')} union all ${spread('below')} limit ${WALL.any}))
    select h.id, h.owner_id as farm_id, h.colour, h.born, h.born_year_only, h.sex, h.gelding, coalesce(o.n, 0) as opened, extract(epoch from now() - h.created_at)::float8 / 86400 as age, h.dna = 'verified' as dna,
      (select count(*)::int from parentage g where g.foal_id = h.id and g.status = 'verified') as parents, exists (select 1 from shows s where s.horse_id = h.id and s.status = 'verified') as won,
      ('x' || left(md5(h.id::text || ${day} || ${me}::text), 7))::bit(28)::int / 268435456.0::float8 as luck
    from pool join horses h on h.id = pool.id left join popular o on o.id = h.id where h.hold is null and h.has_photo and h.owner_id is distinct from ${me}
      and not exists (select 1 from blocks x where (x.person_id = ${me} and x.blocked_id = h.owner_id) or (x.person_id = h.owner_id and x.blocked_id = ${me})) order by h.id`
  return { chosen: rankWall(rows.filter(r => !hidden.has(r.id)).map(r => ({ ...r, type: kind(r), seen: known.has(r.id) })), await taste(me, look, rows.map(r => r.id))).map(h => h.id), without: [...hidden] }
})
