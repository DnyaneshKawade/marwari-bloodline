import assert from 'node:assert/strict'
import test from 'node:test'
import { ASKS, compose, pushAddress, pushKeys, type Matter } from '../domain/notify.ts'
import { translator } from '../domain/language.ts'

const t = translator({}), day = (d: string) => d
const sire: Matter = { kind: 'approval', ask: ASKS.sire, values: { parent: 'Raja', foal: 'Prabhas' }, horse: 2 }
test('one open question is asked as it is, several become one notification', () => {
  assert.deepEqual(compose([sire], t, day), [{ title: 'An approval is waiting for you', body: 'Is Raja the sire of Prabhas?', url: '/approvals', tag: 'approvals' }])
  const two = compose([sire, { ...sire, kind: 'transfer', ask: ASKS.transfer, values: { horse: 'Tara' } }], t, day)
  assert.equal(two.length, 1); assert.equal(two[0].title, '2 approvals are waiting for you')
})
test('each foal that is due has its own notification and opens the mare', () => {
  assert.deepEqual(compose([{ kind: 'foal', ask: '', values: { mare: 'Tara', date: '2027-01-05' }, horse: 7 }], t, day), [{ title: 'Foal expected soon: Tara', body: 'Expected date: 2027-01-05', url: '/horse/7', tag: 'foal-7' }])
  assert.deepEqual(compose([], t, day), [])
})
test('only the push services of browser makers can be reached', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/Q', 'https://wns2-pn1p.notify.windows.com/w/?token=1']) assert.equal(pushAddress(ok), ok)
  for (const no of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.com/', 'https://evil.com/fcm.googleapis.com', 'https://localhost/', 'https://169.254.169.254/', 'https://a@fcm.googleapis.com/', 'https://fcm.googleapis.com:8443/', 'https://evilpush.apple.com/', '', 'x']) assert.equal(pushAddress(no), null, no)
  assert.equal(pushAddress('http://localhost:3998/a', 'http://localhost:3998'), 'http://localhost:3998/a')
  assert.equal(pushKeys('B'.repeat(87), 'a'.repeat(22)), true); assert.equal(pushKeys('B'.repeat(80), 'a'.repeat(22)), false)
})
