// Runs first on Vercel, so that a wrong setting is named before anything else happens.
import postgres from 'postgres'
import { pg } from '../server/pg.ts'
import { connectionProblem, setupProblems } from '../server/setup.ts'

const stop = list => { console.error('\nSETUP PROBLEM\n' + list.map(p => '- ' + p).join('\n') + '\nCorrect it in Vercel under Settings, Environment Variables, then deploy again.\n'); process.exit(1) }
const problems = setupProblems(process.env)
if (problems.length) stop(problems)
const url = process.env.DATABASE_URL, sql = postgres(url, { ...pg(url), max: 1, connect_timeout: 15 })
try { await sql`select 1` } catch (e) { stop([connectionProblem(e)]) }
await sql.end()
console.log('Setup is right, and the database answers')
console.log(process.env.GOOGLE_CLIENT_ID ? 'Google login is on' : 'Google login is off: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set for this environment')
