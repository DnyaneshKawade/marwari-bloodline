import test from 'node:test'
import assert from 'node:assert/strict'
import { readCode } from '../domain/code.ts'

test('a code can be typed or pasted in parts, and nothing else passes', () => {
  for (const s of ['012345', ' 012 345 ', '012-345']) assert.equal(readCode(s), '012345')
  for (const s of ['', '12345', '1234567', '12345a']) assert.equal(readCode(s), '')
})
