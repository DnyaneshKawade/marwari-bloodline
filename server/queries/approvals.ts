import 'server-only'
import type { Me, Show } from '../../domain/types'
import { can } from '../../domain/rights'
import { isMine, notOwn } from '../approver'
import { db } from '../db'
import { expecting } from './horses'
import { askedOf } from './requests'

type Sold = { horse_id: number; name: string; from_name: string; sold_on: string }

/** Everything waiting for this person. */
export async function waitingFor(me: Me) {
  const sql = db(), mine = isMine(sql, me), theirs = notOwn(sql, me)
  const [parents, foals, coverings, transfers, sales, holds, claims, dna, members, shows, reports, conduct, requests] = await Promise.all([
    sql<{ foal_id: number; role: 'sire' | 'dam'; parent_id: number; foal: string; parent: string; born: string | null; born_year_only: boolean; covered_on: string | null; lister: string; approver_id: number | null; foal_photo: string | null; foal_colour: string; parent_photo: string | null; parent_colour: string }[]>`
      select g.*, f.colour as foal_colour, p.colour as parent_colour, (select id from files where horse_id = f.id and kind = 'photo' order by cover desc, created_at desc limit 1) as foal_photo, (select id from files where horse_id = p.id and kind = 'photo' order by cover desc, created_at desc limit 1) as parent_photo, f.name as foal, f.born, f.born_year_only, p.name as parent, l.name as lister from parentage g join horses f on f.id = g.foal_id join horses p on p.id = g.parent_id join people l on l.id = f.listed_by
      where g.status = 'pending' and f.hold is null and ${mine} order by f.id`,
    sql<{ mare_id: number; mare: string; stallion_id: number; stallion: string; covered_on: string }[]>`
      select g.*, m.name as mare, s.name as stallion from pregnancies g join horses m on m.id = g.mare_id join horses s on s.id = g.stallion_id where g.status = 'pending' and ${expecting(sql)} and ${mine}`,
    sql<{ id: number; mare_id: number; mare: string; stallion_id: number; stallion: string; covered_on: string }[]>`
      select g.id, g.mare_id, g.stallion_id, g.covered_on, m.name as mare, s.name as stallion from coverings g join horses m on m.id = g.mare_id join horses s on s.id = g.stallion_id where g.status = 'pending' and ${mine} order by g.id`,
    sql<Sold[]>`select t.horse_id, h.name, p.name as from_name, t.sold_on from transfers t join horses h on h.id = t.horse_id join people p on p.id = t.from_id where to_id = ${me.id}`,
    sql<Sold[]>`select s.horse_id, h.name, p.name as from_name, (select from_date from ownerships where horse_id = h.id order by seq desc limit 1) as sold_on from sales s join people b on b.phone = s.phone join horses h on h.id = s.horse_id join people p on p.id = s.by_id where b.id = ${me.id} and not exists (select 1 from claims c where c.horse_id = s.horse_id and c.person_id = b.id)`,
    can(me, 'hold') ? sql<{ id: number; name: string; hold: string; lister: string }[]>`select h.id, h.name, h.hold, p.name as lister from horses h join people p on p.id = h.listed_by where hold is not null ${theirs} order by h.id` : [],
    can(me, 'claim') ? sql<{ horse_id: number; name: string; who: string; phone: string; owner_name: string | null }[]>`select c.horse_id, h.name, p.name as who, p.phone, h.owner_name from claims c join horse_now h on h.id = c.horse_id join people p on p.id = c.person_id` : [],
    can(me, 'dna') ? sql<{ id: number; name: string; file: string; mime: string; sire: string | null; dam: string | null }[]>`select h.id, h.name, f.id as file, f.mime,
      (select p.name from parentage g join horses p on p.id = g.parent_id where g.foal_id = h.id and role = 'sire') as sire,
      (select p.name from parentage g join horses p on p.id = g.parent_id where g.foal_id = h.id and role = 'dam') as dam
      from horses h join lateral (select id, mime from files where horse_id = h.id and kind = 'dna' order by created_at desc limit 1) f on true where h.dna = 'sent' ${theirs} order by h.id` : [],
    can(me, 'member') ? sql<{ id: number; name: string; farm: string; place: string; phone: string }[]>`select id, name, farm, place, phone from people where status = 'new' and phone is not null order by id` : [],
    can(me, 'show') ? sql<(Show & { horse_id: number; name: string; who: string })[]>`select s.*, h.name, p.name as who from shows s join horses h on h.id = s.horse_id join people p on p.id = s.added_by where s.status = 'pending' and h.hold is null ${theirs} order by s.id` : [],
    can(me, 'report') ? sql<{ id: number; horse_id: number; name: string; reason: string; note: string; who: string }[]>`select r.id, r.horse_id, h.name, r.reason, r.note, p.name as who from reports r join horses h on h.id = r.horse_id join people p on p.id = r.person_id where r.open ${theirs} order by r.id` : [],
    me.role === 'admin' ? sql<{ id: number; about_id: number; name: string; reason: string; note: string; who: string }[]>`select r.id, r.about_id, coalesce(nullif(a.farm, ''), a.name) as name, r.reason, r.note, p.name as who from member_reports r join people a on a.id = r.about_id join people p on p.id = r.person_id where r.open order by r.id` : [],
    askedOf(me.id, 'pending'),
  ])
  return { parents, foals, coverings, transfers, sales, holds, claims, dna, members, shows, reports, conduct, requests, count: conduct.length + requests.length + reports.length + shows.length + parents.length + foals.length + coverings.length + transfers.length + sales.length + holds.length + claims.length + dna.length + members.length }
}

/** Number for the badge. One small query, because it runs on every page. */
export async function waitingCount(me: Me) {
  const sql = db(), mine = isMine(sql, me), theirs = notOwn(sql, me)
  const [r] = await sql<{ n: number }[]>`select ((select count(*) from parentage g join horses f on f.id = g.foal_id where g.status = 'pending' and f.hold is null and ${mine})
    + (select count(*) from pregnancies g where status = 'pending' and ${expecting(sql)} and ${mine}) + (select count(*) from coverings where status = 'pending' and ${mine}) + (select count(*) from covering_requests r join horses s on s.id = r.stallion_id join people p on p.id = r.by_id where s.owner_id = ${me.id} and r.status = 'pending' and p.status = 'active') + (select count(*) from transfers where to_id = ${me.id}) + (select count(*) from sales s join people b on b.phone = s.phone where b.id = ${me.id} and not exists (select 1 from claims c where c.horse_id = s.horse_id and c.person_id = b.id))
    ${can(me, 'hold') ? sql`+ (select count(*) from horses h where hold is not null ${theirs})` : sql``} ${can(me, 'claim') ? sql`+ (select count(*) from claims)` : sql``}
    ${me.role === 'admin' ? sql`+ (select count(*) from member_reports where open)` : sql``} ${can(me, 'report') ? sql`+ (select count(*) from reports r join horses h on h.id = r.horse_id where r.open ${theirs})` : sql``} ${can(me, 'show') ? sql`+ (select count(*) from shows s join horses h on h.id = s.horse_id where s.status = 'pending' and h.hold is null ${theirs})` : sql``}
    ${can(me, 'dna') ? sql`+ (select count(*) from horses h where dna = 'sent' ${theirs})` : sql``} ${can(me, 'member') ? sql`+ (select count(*) from people where status = 'new' and phone is not null)` : sql``})::int as n`
  return r.n
}
