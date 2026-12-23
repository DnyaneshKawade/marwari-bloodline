import 'server-only'
import { publicId } from '../../domain/access'
import { called, kind } from '../../domain/breeding'
import { HELPS, type Helps } from '../../domain/rights'
import { STATUS } from '../../domain/members'
import type { Horse } from '../../domain/types'
import { db } from '../db'
import { siteUrl } from '../site'
import type { Cell } from '../xlsx'

type Sheet = { head: string[]; rows: Cell[][] }
/** Every column is named here one by one, so that a new column of the database, or a password, can never slip into a file. */
export const SHEETS: Record<string, () => Promise<Sheet>> = {
  async members() {
    const rows = await db()<{ id: number; name: string; farm: string; phone: string; email: string | null; status: string; role: string; helps: Helps | null; state: string; district: string; taluka: string; address: string; created_at: Date; last_login: Date | null; owned: number; checked: string | null }[]>`
      select id, name, farm, phone, email, status, role, helps, state, district, taluka, address, created_at, last_login, farm_checked_on as checked, (select count(*)::int from horses where owner_id = p.id) as owned from people p where phone is not null order by id`
    return { head: ['Number', 'Name', 'Stud farm', 'Mobile', 'Email', 'Status', 'Role', 'State', 'District', 'Taluka', 'Address', 'Joined', 'Last login', 'Horses owned', 'Farm verified on'],
      rows: rows.map(p => [p.id, p.name, p.farm, p.phone, p.email, STATUS[p.status], p.role === 'admin' ? 'Admin' : p.helps ? HELPS[p.helps].name : 'Member', p.state, p.district, p.taluka, p.address, p.created_at, p.last_login, p.owned, p.checked]) }
  },
  async horses() {
    const rows = await db()<(Horse & { breeder: string | null; lister: string; added: Date; sire_id: number | null; dam_id: number | null; foals: number })[]>`
      select h.*, b.name as breeder, l.name as lister, h.created_at as added, s.parent_id as sire_id, d.parent_id as dam_id, coalesce(f.n, 0) as foals from horse_now h
      left join people b on b.id = h.breeder_id left join people l on l.id = h.listed_by left join parentage s on s.foal_id = h.id and s.role = 'sire' left join parentage d on d.foal_id = h.id and d.role = 'dam'
      left join (select parent_id, count(*)::int as n from parentage where status <> 'rejected' group by 1) f on f.parent_id = h.id order by h.id`
    const parent = (id: number | null, name: string | null, late: boolean | null, status: string | null): Cell[] => id ? [called({ name: name!, late }), publicId(id), status] : [null, null, null]
    return { head: ['ID', 'Name', 'Type', 'Colour', 'Born', 'Only the year is known', 'Height in inches', 'Owner', 'Stud farm', 'Breeder', 'Sire', 'Sire ID', 'Sire is', 'Dam', 'Dam ID', 'Dam is', 'Foals', 'Stud service', 'Covering charge', 'Place', 'Microchip', 'DNA', 'Markings', 'Listed by', 'Added', 'Public', 'Page'],
      rows: rows.map(h => [publicId(h.id), called(h), kind(h), h.colour_name || h.colour, h.born, h.born_year_only, h.height && +h.height, h.owner_name, h.owner_farm, h.breeder, ...parent(h.sire_id, h.sire_name, h.sire_late, h.sire_status), ...parent(h.dam_id, h.dam_name, h.dam_late, h.dam_status),
        h.foals, h.at_stud, h.stud_fee, h.at_place || h.owner_place, h.microchip, h.dna, h.markings, h.lister, h.added, !h.hold, `${siteUrl}/horse/${h.id}`]) }
  },
}
