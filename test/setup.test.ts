import test from 'node:test'
import assert from 'node:assert/strict'
import { connectionProblem, setupProblems } from '../server/setup.ts'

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
test('Google login needs both values', () => {
  assert.match(setupProblems({ ...env(good), GOOGLE_CLIENT_ID: 'a.apps.googleusercontent.com' })[0], /both/)
  assert.match(setupProblems({ ...env(good), GOOGLE_CLIENTID: 'a', client_secret: 'b' })[0], /Rename "GOOGLE_CLIENTID" and "client_secret"/)
  assert.match(setupProblems({ ...env(good), GOOGLE_CLIENT_ID: 'wrong', GOOGLE_CLIENT_SECRET: 'x' })[0], /must end/)
  assert.deepEqual(setupProblems({ ...env(good), GOOGLE_CLIENT_ID: '1-a.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'x' }), [])
})
test('a refused connection is explained', () => {
  assert.match(connectionProblem({ code: '28P01' }), /password is wrong/)
  assert.match(connectionProblem({ message: 'Tenant or user not found' }), /user or region/)
})
