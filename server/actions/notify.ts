'use server'
import { after } from 'next/server'
import { pushAddress, pushKeys } from '../../domain/notify'
import { sessionHash } from '../auth'
import { db } from '../db'
import { Say, member, run, signedIn, type State } from '../form'
import { getWords } from '../language'
import { welcome } from '../notify'

/** This browser said yes. It is tied to this login. */
export async function savePhone(at: { endpoint: string; p256dh: string; auth: string }): Promise<State> {
  return run(async () => {
    const me = await member(), session = await sessionHash(), endpoint = pushAddress(String(at?.endpoint ?? ''), process.env.PUSH_TEST_URL)
    if (!session || !endpoint || !pushKeys(String(at.p256dh), String(at.auth))) throw new Say('This browser cannot show notifications.')
    const { language } = await getWords()
    await db().begin(async t => {
      await t`delete from push_devices where session_hash = ${session} or endpoint = ${endpoint}`
      await t`insert into push_devices (endpoint, session_hash, person_id, p256dh, auth, language) values (${endpoint}, ${session}, ${me.id}, ${at.p256dh}, ${at.auth}, ${language})`
    })
    after(() => welcome(me.id, endpoint))
    return {}
  })
}

export async function forgetPhone(): Promise<State> {
  return run(async () => {
    const me = await signedIn()
    await db()`delete from push_devices where person_id = ${me.id} and session_hash = ${await sessionHash()}`
    return {}
  })
}

export async function setNotify(kind: string, on: boolean): Promise<State> {
  return run(async () => {
    const me = await signedIn()
    if (kind === 'approvals') await db()`update people set notify_approvals = ${on === true} where id = ${me.id}`
    else if (kind === 'foals') await db()`update people set notify_foals = ${on === true} where id = ${me.id}`
    else if (kind === 'news') await db()`update people set notify_news = ${on === true} where id = ${me.id}`
    return {}
  })
}
