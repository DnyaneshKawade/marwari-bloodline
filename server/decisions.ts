import 'server-only'
import type { Me } from '../domain/types'
import type { Tx } from './db'
import { agree, settleFoals, settleSire } from './coverings'
import { mayAnswer } from './approver'
import { Say, num, text } from './form'
import { moveOwner, ownerJoined } from './ownership'
import { lockHorse, log } from './records'
import { forgetFiles } from './uploads'

/** What a handler gets. Everything runs in one transaction, so an answer is saved completely or not at all. */
type Ask = { t: Tx; me: Me; id: number; yes: boolean; form: FormData }
/** apply may return work to do after the answer is saved. */
type Decision = { adminOnly: boolean; apply: (ask: Ask) => Promise<void | (() => Promise<void>)> }

const gone = () => new Say('This was already answered. Refresh the page.')

const parent = (role: 'sire' | 'dam'): Decision => ({
  adminOnly: false,
  async apply({ t, me, id, yes, form }) {
    const [r] = await t`update parentage set status = ${yes ? 'verified' : 'rejected'}, approver_id = ${me.id}, decided_at = now() where foal_id = ${id} and role = ${role} and parent_id = ${num(form, 'parent')} and status = 'pending' and ${mayAnswer(t, me)} returning 1`
    if (!r) throw gone()
    if (yes && role === 'dam') await settleSire(t, id)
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
      const [r] = yes ? await t`update pregnancies set status = 'verified', approver_id = ${me.id} where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mayAnswer(t, me)} returning 1`
        : await t`delete from pregnancies where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mayAnswer(t, me)} returning 1`
      if (!r) throw gone()
      if (yes) { await agree(t, id, stallion, covered, me.id); await settleFoals(t, id, stallion) }
      await log(t, me, id, `${yes ? 'Verified' : 'Rejected'} in foal`)
    },
  },
  // The owner of the mare answers for a covering that the owner of the stallion wrote down.
  covering: {
    adminOnly: false,
    async apply({ t, me, id, yes }) {
      const [c] = await t<{ mare_id: number; stallion_id: number; covered_on: string }[]>`update coverings set status = ${yes ? 'verified' : 'rejected'}, approver_id = ${me.id}, decided_at = now() where id = ${id} and status = 'pending' and ${mayAnswer(t, me)} returning mare_id, stallion_id, covered_on`
      if (!c) throw gone()
      if (yes) { await t`update pregnancies set status = 'verified' where mare_id = ${c.mare_id} and stallion_id = ${c.stallion_id} and covered_on = ${c.covered_on}`; await settleFoals(t, c.mare_id, c.stallion_id) }
      for (const horse of [c.mare_id, c.stallion_id]) await log(t, me, horse, `${yes ? 'Confirmed' : 'Rejected'} the covering on ${c.covered_on}`)
    },
  },
  transfer: {
    adminOnly: false,
    async apply({ t, me, id, yes }) {
      const h = await lockHorse(t, id)
      const [r] = await t<{ sold_on: string }[]>`delete from transfers where horse_id = ${id} and to_id = ${me.id} returning sold_on`
      if (!r) throw gone()
      if (yes) await moveOwner(t, h, me.id, r.sold_on)
      await log(t, me, id, yes ? 'Accepted the transfer' : 'Declined the transfer')
    },
  },
  // The horse is already in the buyer's name, and the buyer has now joined with the number the seller gave.
  sale: {
    adminOnly: false,
    async apply({ t, me, id, yes }) {
      const h = await lockHorse(t, id)
      const [s] = await t`delete from sales where horse_id = ${id} and phone = (select phone from people where id = ${me.id}) returning 1`
      if (!s || h.owner_member) throw gone()
      if (yes) await ownerJoined(t, h, me.id)
      await log(t, me, id, yes ? 'Accepted the horse as its new owner' : 'Said that this horse was not sold to them')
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
      if (yes) await ownerJoined(t, h, c.person_id)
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
