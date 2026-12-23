'use server'
import { HELPS, isHelps } from '../../domain/rights'
import { db } from '../db'
import { type State, admin, lines, num, refuse, run, text } from '../form'
import { log } from '../records'

/** Notes are for admin only. The log says that one was written, not what it says. */
export async function addNote(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), note = lines(f, 'note', 1000)
    if (!note) throw refuse('Write the note first.')
    await db().begin(async t => {
      const [p] = await t<{ name: string }[]>`select name from people where id = ${id} and phone is not null`
      if (!p) throw refuse('This member was not found.')
      await t`insert into member_notes (member_id, by_id, note) values (${id}, ${me.id}, ${note})`
      await log(t, me, null, `Wrote a private note about ${p.name}`, id)
    })
    return { ok: 'Saved.' }
  })
}
export async function removeNote(_: State, f: FormData) {
  return run(async () => {
    const me = await admin()
    await db().begin(async t => {
      const [n] = await t<{ member_id: number; name: string }[]>`delete from member_notes n using people p where n.id = ${num(f, 'id')} and p.id = n.member_id returning n.member_id, p.name`
      if (!n) throw refuse('This note is gone already.')
      await log(t, me, null, `Removed a private note about ${n.name}`, n.member_id)
    })
    return { ok: 'Saved.' }
  })
}
/** Lets a member answer some of admin's questions, or takes that away. Every page and action reads it afresh. */
export async function setHelps(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), asked = text(f, 'helps'), helps = isHelps(asked) ? asked : null
    if (asked && !helps) throw refuse('Choose what this member may do.')
    await db().begin(async t => {
      const [p] = await t<{ name: string }[]>`update people set helps = ${helps} where id = ${id} and role = 'member' and status = 'active' and phone is not null returning name`
      if (!p) throw refuse('Only an approved member can help.')
      await log(t, me, null, helps ? `Made ${p.name} a ${HELPS[helps].name}` : `Took the extra rights from ${p.name}`, id)
    })
    return { ok: 'Saved.' }
  })
}
