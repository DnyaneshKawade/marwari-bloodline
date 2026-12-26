import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('the site vouches for the same app that the Android project builds', () => {
  const [{ relation, target }] = JSON.parse(read('public/.well-known/assetlinks.json'))
  assert.deepEqual(relation, ['delegate_permission/common.handle_all_urls'])
  assert.equal(target.package_name, read('android/app/build.gradle').match(/applicationId = '([^']+)'/)?.[1])
  assert.ok(target.sha256_cert_fingerprints.length)
  for (const x of target.sha256_cert_fingerprints) assert.match(x, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
})
