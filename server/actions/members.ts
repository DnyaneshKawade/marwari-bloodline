'use server'
import { db } from '../db'
import { type State, admin, lines, num, refuse, run } from '../form'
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
