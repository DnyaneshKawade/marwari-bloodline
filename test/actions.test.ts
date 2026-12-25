import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// These have their own checks: they work without a login, or only end or choose something for this very browser.
const OPEN = ['register', 'finishRegister', 'sendCode', 'checkCode', 'login', 'logout', 'setLanguage', 'leaveView']
// These only read, so admin may use them while looking as a member. They ask who may see it instead.
const READS = ['moreHorses']

test('every action begins with the check that also keeps admin from saving while looking as a member', () => {
  const dir = new URL('../server/actions/', import.meta.url), seen: string[] = []
  for (const file of readdirSync(dir)) {
    const parts = readFileSync(new URL(file, dir), 'utf8').split(/^export async function /m).slice(1)
    for (const p of parts) {
      const name = p.match(/^\w+/)![0]; seen.push(name)
      if (READS.includes(name)) { assert.match(p, /const me = await getMe\(\)\n  if \(!me \|\| !seesAll\(me\) \|\| !await mayOpen\(/, `${file}: ${name}`); assert.doesNotMatch(p, /insert|update|delete/i) }
      else if (!OPEN.includes(name)) assert.match(p, /const me = await (signedIn|member|admin)\(\)/, `${file}: ${name}`)
    }
  }
  assert.ok(seen.length > 20); for (const o of [...OPEN, ...READS]) assert.ok(seen.includes(o), o)
})
