// Fills an EMPTY database with made-up horses, to look at the design. Refuses when any horse exists.
import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { hashPassword } from '../server/password.ts'
import { pointOf } from '../server/areas.ts'
import { nameKey } from '../domain/breeding.ts'

const sql = postgres(process.env.DATABASE_URL, { ...pg(process.env.DATABASE_URL ?? ''), max: 1 })
if ((await sql`select 1 from horses limit 1`).length) { console.error('This database already has horses. Nothing was added.'); process.exit(1) }
const pw = await hashPassword('demo-password'), who = {}
for (const [k, name, farm, place, phone] of [['a', 'Devraj Rathore', 'Rathore Stud', 'Pali', '9000000101'], ['b', 'Meera Shekhawat', 'Lal Haveli Stud', 'Jhunjhunu', '9000000102'], ['c', 'Imran Qureshi', 'Qureshi Stables', 'Nagaur', '9000000103'], ['d', 'Kishan Patil', 'Patil Stud Farm', 'Pune', '9000000104'], ['u', 'Ajit Kumar', '', 'Barmer', null]])
  who[k] = (await sql`insert into people (name, farm, place, phone, password, status) values (${name}, ${farm}, ${place}, ${phone}, ${phone && pw}, 'active') returning id`)[0].id
const id = {}
// name, sex, born, colour, owner, dna, sire, dam, marks (v verified, p pending)
for (const [n, sex, born, colour, o, dna, s, d, marks = 'vv'] of [
  ['Sultan', 'male', 1994, 'bay', 'u', 'none'], ['Chandni', 'female', 1996, 'grey', 'u', 'none'], ['Badal', 'male', 1995, 'white', 'u', 'none'], ['Kesari', 'female', 1997, 'chestnut', 'u', 'none'], ['Toofan', 'male', 1996, 'black', 'u', 'none'], ['Rajwanti', 'female', 1998, 'bay', 'u', 'none'],
  ['Kohinoor', 'male', '2004-02-17', 'dark-bay', 'a', 'none', 'Sultan', 'Chandni'], ['Heera', 'female', '2005-03-22', 'flea-bitten', 'b', 'none', 'Badal', 'Kesari'], ['Rangeela', 'male', '2006-04-02', 'chestnut', 'c', 'none', 'Toofan', 'Rajwanti'], ['Moti', 'female', '2007-01-30', 'palomino', 'c', 'none', 'Sultan', 'Kesari'],
  ['Ranbanka', 'male', '2013-02-08', 'black', 'd', 'verified', 'Kohinoor', 'Heera'], ['Padmini', 'female', '2014-03-19', 'skewbald', 'b', 'none', 'Rangeela', 'Moti'], ['Gulnaar', 'female', '2015-02-25', 'bay', 'c', 'verified', 'Kohinoor', 'Moti'],
  ['Shamsher', 'male', '2022-03-10', 'piebald', 'b', 'verified', 'Ranbanka', 'Padmini'], ['Noor', 'female', '2023-10-12', 'chamba', 'c', 'verified', 'Ranbanka', 'Gulnaar', 'vv'], ['Bijli', 'female', '2025-08-20', 'sanjab', 'b', 'none', 'Ranbanka', 'Padmini', 'pv'], ['Veer', 'male', '2026-02-11', 'dark-bay', 'c', 'none', 'Ranbanka', 'Gulnaar', 'pv']]) {
  const day = typeof born === 'number' ? born + '-07-01' : born
  id[n] = (await sql`insert into horses (name, name_key, sex, born, born_year_only, colour, listed_by, dna) values (${n}, ${nameKey(n)}, ${sex}, ${day}, ${typeof born === 'number'}, ${colour}, ${who[o === 'u' ? 'a' : o]}, ${dna}) returning id`)[0].id
  await sql`insert into ownerships (horse_id, person_id, from_date) values (${id[n]}, ${who[o]}, ${typeof born === 'number' ? null : day})`
  for (const [role, p, m] of [['sire', s, marks[0]], ['dam', d, marks[1]]]) if (p) await sql`insert into parentage (foal_id, role, parent_id, status, approver_id) select ${id[n]}, ${role}, ${id[p]}, ${m === 'v' ? 'verified' : 'pending'}, owner_id from horses where id = ${id[p]}`
}
for (const [n, show, place, year, cls, result, status] of [['Ranbanka', 'Marwari Horse Show', 'Jodhpur', 2019, 'Stallion', 'First', 'verified'], ['Ranbanka', 'Marwari Horse Show', 'Pune', 2021, 'Best animal of the show', 'Winner', 'pending'], ['Shamsher', 'Marwari Horse Show', 'Jodhpur', 2024, 'Colt, two teeth', 'Second', 'verified']])
  await sql`insert into shows (horse_id, show, place, year, class, result, status, added_by) values (${id[n]}, ${show}, ${place}, ${year}, ${cls}, ${result}, ${status}, ${who.d})`
await sql`insert into pregnancies values (${id.Gulnaar}, ${id.Ranbanka}, '2026-06-10', 'verified', ${who.d})`
const spot = (state, district) => ({ state, district, place: `${district}, ${state}`, ...pointOf({ state, district, taluka: '' }) })
for (const [k, place] of [['a', 'Pali'], ['b', 'Jhunjhunu'], ['c', 'Nagaur'], ['d', 'Pune'], ['u', 'Barmer']])
  await sql`update people set contact = phone, ${sql(spot(k === 'd' ? 'Maharashtra' : 'Rajasthan', place))} where id = ${who[k]}`
for (const [n, fee, note] of [['Ranbanka', 31000, 'One free repeat covering in the same season'], ['Kohinoor', 21000, ''], ['Rangeela', null, '']])
  await sql`update horses set at_stud = true, stud_fee = ${fee}, stud_note = ${note} where id = ${id[n]}`
await sql`update people set about = ${'We have bred Marwari horses for three generations.\nVisitors are welcome in the morning.'}, founded = 1968 where id = ${who.d}`
console.log('Demo horses added. Log in with 9000000101 to 9000000104 and demo-password.')
await sql.end()
