'use server'
import { FEATURES, isFeature } from '../../domain/features'
import { db } from '../db'
import { type State, admin, refuse, run, text } from '../form'
import { log } from '../records'

/** Turn a part of the site on or off for everybody. */
export async function setFeature(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), name = text(f, 'name'), on = f.get('on') === 'yes'
    if (!isFeature(name)) throw refuse('This part of the site was not found.')
    await db().begin(async t => {
      const [changed] = await t`update features set is_on = ${on} where name = ${name} and is_on <> ${on} returning 1`
      if (changed) await log(t, me, null, `Turned ${on ? 'on' : 'off'}: ${FEATURES[name].name}`)
    })
    return {}
  })
}
