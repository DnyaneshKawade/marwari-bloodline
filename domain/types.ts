/** Shapes that the pages, the rules and the database code share. */

export type Horse = {
  id: number; name: string; name_key: string; sex: 'male' | 'female'; gelding: boolean; born: string | null; born_year_only: boolean
  colour: string; colour_name: string; markings: string; about: string; height: number | null; measured_on: string | null; microchip: string | null; dna: 'none' | 'sent' | 'verified' | 'mismatch'
  late: boolean; listed_by: number; hold: string | null; photo: string | null
  owner_id: number | null; owner_name: string | null; owner_farm: string | null; owner_place: string | null; owner_member: boolean | null
  at_state: string; at_district: string; at_taluka: string; at_address: string; at_place: string
  owner_contact: string | null; at_stud: boolean; stud_fee: number | null; stud_note: string; for_sale: boolean; sale_price: number | null; sale_note: string
  sire_name: string | null; sire_late: boolean | null; sire_status: Status | null; dam_name: string | null; dam_late: boolean | null; dam_status: Status | null
}

/** How admin made sure that a stud farm is real. */
export type FarmCheck = 'call' | 'visit'
export type Person = { id: number; name: string; farm: string; place: string; member: boolean; admin: boolean; contact: string | null; address: string; state: string; district: string; taluka: string; lat: number | null; lng: number | null; about: string; founded: number | null; map_url: string; photo: string | null; joined: string; farm_check: FarmCheck | null; farm_checked_on: string | null }

export type Status = 'pending' | 'verified' | 'rejected'

export type Link = { foal_id: number; role: 'sire' | 'dam'; parent_id: number; status: Status; approver_id: number | null; approver_name: string | null; approver_member: boolean | null; covered_on: string | null }

export type Node = { path: string; id: number; name: string; late: boolean; year: string | null; status: Status; held: boolean; photo: string | null; colour: string }

export type Show = { id: number; show: string; place: string; year: number; class: string; result: string; status: 'pending' | 'verified'; fair_id: number | null }

export type Hit = { id: number; name: string; late: boolean; code: string; year: string; owner: string; photo: string | null; colour: string; parents: string }

export type Me = { id: number; name: string; farm: string; role: 'member' | 'admin'; status: 'new' | 'active'
  /** The questions of admin that this member may answer too, see rights.ts. */
  helps: 'helper' | 'dna' | null
  /** Google or a code sent by email has confirmed who this is. */ sure?: boolean
  /** In the first days of an account that opened without admin. */ fresh?: boolean
  /** Not yet noted as here today. */ unseen?: boolean
  /** Set while admin looks at the site as this member. over: the time is up, and the login is admin's own again, but nothing can be saved until they leave. */
  look: { name: string; ends: string; over: boolean } | null }
/** All that a visitor gets of a horse in a list. */
export type Glance = Pick<Horse, 'id' | 'name' | 'late' | 'photo' | 'colour'>
