'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sessionHash } from '../auth'
import { db } from '../db'
import { Say, type State, admin, num, run, text } from '../form'
import { log } from '../records'

/** Admin sees the site as this member does. signedIn() refuses every change until they leave. */
export async function startView(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), reason = text(f, 'reason', 200), session = await sessionHash()
    if (reason.length < 5) throw new Say('Write what you want to check. The member will see it.')
    await db().begin(async t => {
      const [p] = await t<{ name: string }[]>`select name from people where id = ${id} and phone is not null and role = 'member' and status <> 'blocked'`
      if (!p || !session) throw new Say('This member was not found.')
      await t`insert into support_views (session_hash, admin_id, member_id, reason) values (${session}, ${me.id}, ${id}, ${reason})`
      await log(t, me, null, `Began to look as ${p.name}, for 15 minutes at most: ${reason}`, id)
    })
    return { to: '/' }
  })
}

/** Works after the time is over too. It needs no member(), because it only ends the look of this very login. */
export async function leaveView() {
  const session = await sessionHash()
  if (session) await db().begin(async t => {
    const [v] = await t<{ admin_id: number; member_id: number; name: string }[]>`update support_views v set ended_at = least(now(), ends_at) from people p where p.id = v.member_id and session_hash = ${session} and ended_at is null returning admin_id, member_id, p.name`
    if (v) await log(t, { id: v.admin_id }, null, `Stopped looking as ${v.name}`, v.member_id)
  })
  revalidatePath('/', 'layout')
  redirect('/members')
}
