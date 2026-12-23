'use server'
import { LIST_NAME, MAX_LISTS, MAX_SAVED } from '../../domain/saved'
import { type Tx, db } from '../db'
import { Say, type State, num, run, signedIn, text } from '../form'

/** Same order for everybody who changes the lists of one member, so that the limits hold. */
const mine = (t: Tx, me: number) => t`select 1 from people where id = ${me} for update`
async function save(t: Tx, me: number, horse: number) {
  const [h] = await t`select 1 from horses where id = ${horse} and hold is null`
  if (!h) throw new Say('This horse is not in the register.')
  const [{ n }] = await t<{ n: number }[]>`select count(*)::int as n from saved_horses where person_id = ${me} and horse_id <> ${horse}`
  if (n >= MAX_SAVED) throw new Say('You can save {n} horses at most.', { n: MAX_SAVED })
  await t`insert into saved_horses (person_id, horse_id) values (${me}, ${horse}) on conflict do nothing`
}
async function named(t: Tx, me: number, name: string, id = 0) {
  if (!name) throw new Say('Give the list a name.')
  if ((await t`select 1 from lists where person_id = ${me} and lower(name) = lower(${name}) and id <> ${id}`).length) throw new Say('You already have a list with this name.')
}

/** The mark on a horse. Taking it away takes the horse out of every list too. */
export async function saveHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), horse = num(f, 'horse')
    if (f.get('save') === 'yes') await db().begin(async t => { await mine(t, me.id); await save(t, me.id, horse) })
    else await db()`delete from saved_horses where person_id = ${me.id} and horse_id = ${horse}`
    return {}
  })
}
/** Puts a horse in the ticked lists and takes it out of the others. A new list can be made on the way. */
export async function chooseLists(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), horse = num(f, 'horse'), name = text(f, 'name', LIST_NAME), ticked = f.getAll('list').map(Number).filter(n => Number.isInteger(n) && n > 0 && n <= 2147483647)
    await db().begin(async t => {
      await mine(t, me.id); await save(t, me.id, horse)
      if (name) {
        await named(t, me.id, name)
        const [l] = await t<{ id: number }[]>`insert into lists (person_id, name) select ${me.id}, ${name} where (select count(*) from lists where person_id = ${me.id}) < ${MAX_LISTS} returning id`
        if (!l) throw new Say('You can have {n} lists at most.', { n: MAX_LISTS })
        ticked.push(l.id)
      }
      await t`delete from list_horses where person_id = ${me.id} and horse_id = ${horse} and list_id <> all(${ticked}::int[])`
      await t`insert into list_horses (list_id, person_id, horse_id) select id, person_id, ${horse} from lists where person_id = ${me.id} and id = any(${ticked}::int[]) on conflict do nothing`
    })
    return { to: '/horse/' + horse }
  })
}
export async function renameList(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), id = num(f, 'list'), name = text(f, 'name', LIST_NAME)
    await db().begin(async t => {
      await mine(t, me.id); await named(t, me.id, name, id)
      if (!(await t`update lists set name = ${name} where id = ${id} and person_id = ${me.id} returning 1`).length) throw new Say('This list is gone already.')
    })
    return { ok: 'Saved.' }
  })
}
export async function removeList(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn()
    await db()`delete from lists where id = ${num(f, 'list')} and person_id = ${me.id}`
    return { to: '/saved' }
  })
}
