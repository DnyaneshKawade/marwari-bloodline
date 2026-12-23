import assert from 'node:assert/strict'
import test from 'node:test'
import { publicChange } from '../domain/history.ts'

test('changes of parents, owner and marks are public', () => {
  assert.deepEqual(publicChange('Named Old King (MBR-0012) as sire'), { text: 'Sire named: {name}', name: 'Old King', byAdmin: undefined })
  assert.equal(publicChange('Removed Moti (White) as dam')?.name, 'Moti (White)')
  assert.equal(publicChange('DNA report: verified')?.byAdmin, true)
  assert.equal(publicChange('Edited details, breeder was Ram: was Raja, born 2015-01-01')?.text, 'Name or birth date changed')
})
test('a name in the log never reaches the page, except the name of a parent', () => {
  for (const what of ['Sold to Ram Singh on 2026-01-01', 'Approved the ownership claim. Owner was Ram Singh', 'Joined with the duplicate Moti (MBR-0004)', 'Edited details: was Raja, born not known']) { const c = publicChange(what); assert.ok(c); assert.equal(c.name, undefined) }
})
test('everything else stays with admin', () => {
  for (const what of ['Reported: Wrong owner', 'Dealt with a report: Wrong owner', 'Claimed as owner', 'Refused the ownership claim', 'Transfer sent to Ram Singh', 'Transfer cancelled', 'At stud, covering charge ₹25,000', 'For sale, price ₹2,50,000', 'Not for sale', 'Added a video link', 'Wrote an update', 'Removed an update', 'Added a photo', 'Removed a photo', 'Added show record: First, Mares, Fair 2024',
    'Removed show record: First, Mares, Fair 2024', 'Edited details', 'Edited details, breeder was Ram', 'Covered Rani (MBR-0002) on 2026-01-01', 'Removed entry Raja: possible duplicate', 'DNA report: none', 'Something new that nobody thought of']) assert.equal(publicChange(what), null, what)
})
