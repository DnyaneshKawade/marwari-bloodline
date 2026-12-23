import { pg } from '../server/pg.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { connectionProblem, googleProblem, mailProblem, setupProblems } from '../server/setup.ts'

test('one query at a time on the pooler, which stops answering otherwise', () => {
  assert.deepEqual(pg(good), { ssl: 'require', prepare: false, max_pipeline: 1 })
  assert.deepEqual(pg('postgres://postgres@localhost:5432/x'), { prepare: true })
})
const good = 'postgresql://postgres.abc123:Secret99@aws-1-ap-south-1.pooler.supabase.com:6543/postgres'
const env = (DATABASE_URL?: string) => ({ DATABASE_URL, ADMIN_PHONE: '9876543210', ADMIN_PASSWORD: 'long-enough' })

test('a right setup has no problems', () => {
  assert.deepEqual(setupProblems(env(good)), [])
  assert.deepEqual(setupProblems(env('postgres://postgres:test@localhost:5432/postgres')), [])
})
test('each wrong setting is named, without the password', () => {
  for (const [url, says] of [
    [undefined, /missing/], [' ' + good, /space/], [`"${good}"`, /quote/], ['https://abc123.supabase.co', /postgresql:/], ['DATABASE_URL=' + good, /nothing before/],
    [good.replace('Secret99', '[YOUR-PASSWORD]'), /placeholder/], [good.replace('Secret99', 'NAYA_PASSWORD'), /placeholder/], [good.replace('Secret99', 'Secret@99'), /character/], [good.replace('Secret99', 'Secret#99'), /character/],
    ['postgresql://postgres:Secret99@db.abc123.supabase.co:5432/postgres', /direct/], [good.replace('6543', '5432'), /6543/], [good.replace('postgres.abc123', 'postgres'), /user/],
  ] as const) {
    const [p] = setupProblems(env(url))
    assert.match(p ?? '', says, url); assert.doesNotMatch(p, /Secret/)
  }
  assert.equal(setupProblems({ ...env(good), ADMIN_PHONE: '12', ADMIN_PASSWORD: 'short' }).length, 2)
})
test('Google login says why it is off, and never stops the site', () => {
  const id = '1-a.apps.googleusercontent.com', g = (o: Record<string, string>) => googleProblem({ ...env(good), ...o })
  assert.equal(g({ GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: 'x' }), null)
  assert.match(g({})!, /not set/)
  assert.match(g({ GOOGLE_CLIENT_ID: id })!, /SECRET is missing/)
  assert.match(g({ GOOGLE_CLIENTID: id, client_secret: 'b' })!, /Rename "GOOGLE_CLIENTID" and "client_secret"/)
  assert.match(g({ GOOGLE_CLIENT_ID: 'GOCSPX-abc', GOOGLE_CLIENT_SECRET: id })!, /swapped/)
  assert.match(g({ GOOGLE_CLIENT_ID: id + ' ', GOOGLE_CLIENT_SECRET: 'x' })!, /must end/)
  assert.deepEqual(setupProblems({ ...env(good), GOOGLE_CLIENT_ID: 'wrong' }), [])
})
test('a refused connection is explained', () => {
  assert.match(connectionProblem({ code: '28P01' }), /password is wrong/)
  assert.match(connectionProblem({ message: 'Tenant or user not found' }), /user or region/)
})

test('the settings for sending codes are checked before anybody waits for one', () => {
  const ok = { MAIL_USER: 'studbook@gmail.com', MAIL_PASSWORD: 'abcd efgh ijkl mnop' }
  assert.equal(mailProblem(ok), null); assert.match(mailProblem({})!, /not set/); assert.match(mailProblem({ ...ok, MAIL_PASSWORD: '' })!, /MAIL_PASSWORD is missing/)
  assert.match(mailProblem({ ...ok, MAIL_USER: 'studbook' })!, /full Gmail/); assert.match(mailProblem({ ...ok, MAIL_PASSWORD: 'my own password' })!, /app password/)
})
