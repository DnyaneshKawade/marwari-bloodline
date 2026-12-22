import 'server-only'
import { today } from '../domain/breeding'
import type { Me } from '../domain/types'
import type { Tx } from './db'
import { Say, num, text } from './form'
import { lockHorse, log } from './records'
import { forgetFiles } from './uploads'

/** What a handler gets. Everything runs in one transaction, so an answer is saved completely or not at all. */
type Ask = { t: Tx; me: Me; id: number; yes: boolean; form: FormData }
/** apply may return work to do after the answer is saved. */
type Decision = { adminOnly: boolean; apply: (ask: Ask) => Promise<void | (() => Promise<void>)> }

const gone = () => new Say('This was already answered. Refresh the page.')

/** Admin also answers for owners who are not members. */
const mine = (t: Tx, me: Me) => me.role === 'admin' ? t`(approver_id = ${me.id} or approver_id is null or approver_id in (select id from people where phone is null))` : t`approver_id = ${me.id}`

const parent = (role: 'sire' | 'dam'): Decision => ({
  adminOnly: false,
  async apply({ t, me, id, yes, form }) {
    const [r] = await t`update parentage set status = ${yes ? 'verified' : 'rejected'}, approver_id = ${me.id}, decided_at = now() where foal_id = ${id} and role = ${role} and parent_id = ${num(form, 'parent')} and status = 'pending' and ${mine(t, me)} returning 1`
    if (!r) throw gone()
    await log(t, me, id, `${yes ? 'Verified' : 'Rejected'} the ${role}`)
  },
})

/** One entry per kind of answer. A new kind is a new entry here, and nothing else changes. */
export const DECISIONS: Record<string, Decision> = {
  sire: parent('sire'),
  dam: parent('dam'),
  foal: {
    adminOnly: false,
    async apply({ t, me, id, yes, form }) {
      const stallion = num(form, 'parent'), covered = text(form, 'covered')
      const [r] = yes ? await t`update pregnancies set status = 'verified', approver_id = ${me.id} where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mine(t, me)} returning 1`
        : await t`delete from pregnancies where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mine(t, me)} returning 1`
      if (!r) throw gone()
      await log(t, me, id, `${yes ? 'Verified' : 'Rejected'} in foal`)
    },
  },
  transfer: {
    adminOnly: false,
    async apply({ t, me, id, yes }) {
      const h = await lockHorse(t, id)
      const [r] = await t<{ from_id: number }[]>`delete from transfers where horse_id = ${id} and to_id = ${me.id} returning from_id`
      if (!r || r.from_id !== h.owner_id) throw gone()
      if (yes) {
        await t`insert into ownerships (horse_id, person_id, from_date) values (${id}, ${me.id}, ${today()})`
        // The charge was set by the old owner, so the new one starts without it.
        await t`update horses set at_stud = false, stud_fee = null, stud_note = '' where id = ${id}`
      }
      await log(t, me, id, yes ? 'Accepted the transfer' : 'Declined the transfer')
    },
  },
  show: {
    adminOnly: true,
    async apply({ t, me, id, yes }) {
      const [r] = yes ? await t`update shows set status = 'verified' where id = ${id} and status = 'pending' returning horse_id, show, year` : await t`delete from shows where id = ${id} and status = 'pending' returning horse_id, show, year`
      if (!r) throw gone()
      await log(t, me, r.horse_id, `${yes ? 'Verified' : 'Rejected'} show record: ${r.show} ${r.year}`)
    },
  },
  hold: {
    adminOnly: true,
    async apply({ t, me, id, yes }) {
      const h = await lockHorse(t, id)
      if (!h.hold) throw gone()
      const files = yes ? [] : await t<{ id: string; stored: boolean }[]>`select id, stored from files where horse_id = ${id}`
      if (yes) await t`update horses set hold = null where id = ${id}`
      else await t`delete from horses where id = ${id}`
      await log(t, me, id, yes ? 'Made public' : `Removed entry ${h.name}: ${h.hold}`)
      return () => forgetFiles(files)
    },
  },
  claim: {
    adminOnly: true,
    async apply({ t, me, id, yes }) {
      const h = await lockHorse(t, id)
      const [c] = await t<{ person_id: number }[]>`delete from claims where horse_id = ${id} returning person_id`
      if (!c || h.owner_member) throw gone()
      if (yes) {
        await t`update ownerships set person_id = ${c.person_id} where seq = (select max(seq) from ownerships where horse_id = ${id})`
        await t`update parentage set approver_id = ${c.person_id} where parent_id = ${id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
        await t`update pregnancies set approver_id = ${c.person_id} where stallion_id = ${id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
      }
      await log(t, me, id, yes ? `Approved the ownership claim. Owner was ${h.owner_name ?? 'not known'}` : 'Refused the ownership claim')
    },
  },
  dna: {
    adminOnly: true,
    async apply({ t, me, id, form }) {
      const h = await lockHorse(t, id)
      const to = ({ yes: 'verified', mismatch: 'mismatch', no: 'none' } as const)[text(form, 'answer') as 'yes' | 'mismatch' | 'no']
      const [file] = await t<{ id: string }[]>`select id from files where horse_id = ${id} and kind = 'dna' order by created_at desc limit 1`
      if (!to || h.dna !== 'sent' || !file || file.id !== text(form, 'file')) throw gone()
      await t`update horses set dna = ${to} where id = ${id}`
      await log(t, me, id, 'DNA report: ' + to)
    },
  },
  report: {
    adminOnly: true,
    async apply({ t, me, id, yes }) {
      const [r] = await t<{ horse_id: number; reason: string }[]>`update reports set open = false where id = ${id} and open returning horse_id, reason`
      if (!r) throw gone()
      await log(t, me, r.horse_id, `${yes ? 'Dealt with' : 'Dismissed'} a report: ${r.reason}`)
    },
  },
}
