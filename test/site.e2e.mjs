// Runs the main journeys in a browser against a running site with an empty test database.
// SITE_URL, ADMIN_PHONE and ADMIN_PASSWORD come from the environment; CHROME can name a browser.
import { inflateRawSync } from 'node:zlib'
import ece from 'http_ece'
import { createECDH, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { createServer as createMail } from 'node:net'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import sharp from 'sharp'

const site = process.env.SITE_URL ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
let failed = 0
// Takes the letters of the site, as Gmail would. The newest one for each address is kept.
const letters = new Map()
createMail(s => {
  let to = '', data = null; s.write('220 test\r\n'); s.on('error', () => {})
  s.on('data', d => {
    for (const line of String(d).split('\r\n')) {
      if (data !== null) { if (line !== '.') data += line + '\n'; else { letters.set(to, data); data = null; s.write('250 ok\r\n') } continue }
      if (/^RCPT/i.test(line)) to = /<(.+?)>/.exec(line)[1]
      if (/^DATA/i.test(line)) { data = ''; s.write('354 go\r\n') } else if (/^QUIT/i.test(line)) s.end('221 bye\r\n'); else if (line) s.write('250 ok\r\n')
    }
  })
}).listen(2525)
const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) failed++ }
const jpg = tmpdir() + '/horse.jpg', pdf = tmpdir() + '/report.pdf'
await sharp({ create: { width: 2400, height: 1800, channels: 3, background: '#a5672c' } }).withExif({ IFD0: { Copyright: 'secret-place' } }).jpeg().toFile(jpg)
await writeFile(pdf, '%PDF-1.4\n%%EOF')

const typeOf = ({ sex = 'male', born = '', year }) => sex === 'gelding' ? sex : (Date.now() - new Date(born || year || '1990')) / 864e5 < 1461 ? (sex === 'male' ? 'colt' : 'filly') : sex === 'male' ? 'stallion' : 'mare'
async function person() {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror', e => check('no page error: ' + e.message, false))
  const u = {
    p, c, go: path => p.goto(site + path), 
    // Everything on the page, also in the tabs of a horse that are not open.
    main: () => p.locator('main').evaluate(m => { const shut = [...m.querySelectorAll('.tabpart[hidden]')]; for (const x of shut) x.hidden = false; const text = m.innerText; for (const x of shut) x.hidden = true; return text }),
    async tab(id) { await p.locator(`.jump a[href="#${{ updates: 'photos', shows: 'details' }[id] ?? id}"]`).click(); await p.locator('#' + id).waitFor() },
    async part(id) { await u.tab(id); return p.locator('#' + id).innerText() },
    async send(button) { const at = p.url(); await p.getByRole('button', { name: button, exact: true }).click(); await Promise.race([p.waitForURL(x => x.href !== at), p.locator('main form .err, main form .ok').first().waitFor()]); await p.waitForLoadState() },
    async where(...at) { for (const [i, k] of ['state', 'district', 'taluka'].entries()) await p.selectOption(`[name=${k}]`, { label: at[i] }); if (at[3]) await p.fill('[name=address]', at[3]) },
    /** Asks for a code on the open page and types it. */
    async code(email, wrong) { letters.delete(email); await p.locator('main [name=email]').fill(email); await u.send('Send me a code'); const code = /Your code is (\d{6})/.exec(letters.get(email))?.[1]; await p.fill('[name=code]', wrong ?? code); await u.send('Continue'); return code },
    async register(name, farm, phone) { await u.go('/register'); await u.code(phone + '@example.com'); await u.where('Rajasthan', 'Pali', 'Pali', 'Pali'); for (const [k, v] of Object.entries({ name, farm, phone })) await p.fill(`[name=${k}]`, v); await u.send('Register') },
    async login(phone, pw) { await u.go('/login'); if (!pw) return u.code(phone + '@example.com'); await p.getByText('I have a password').click(); await p.fill('[name=login]', phone); await p.fill('[name=password]', pw); await u.send('Log in') },
    async add(f) {
      await u.go('/add')
      await p.locator('label', { has: p.locator(`[name=whose][value=${f.owner !== undefined ? 'other' : 'mine'}]`) }).click(); if (f.owner) await p.fill('[name=owner]', f.owner)
      await p.locator('label', { has: p.locator(`[name=breeder][value=${f.breeder ? 'other' : f.bred ?? 'unknown'}]`) }).click(); if (f.breeder) await p.fill('[name=breeder_name]', f.breeder)
      await p.fill('[name=name]', f.name); await p.locator('label', { has: p.locator(`[name=type][value=${typeOf(f)}]`) }).click(); await p.locator('label', { has: p.locator(`[name=colour][value=${f.colour ?? 'bay'}]`) }).click(); if (f.typed) await p.fill('[name=colour_name]', f.typed)
      for (const k of ['born', 'year']) if (f[k]) await p.fill(`[name=${k}]`, f[k])
      await p.getByRole('button', { name: 'Next: parents' }).click(); if (f.covered) await p.fill('[name=covered]', f.covered)
      if (f.sire) await u.pick('Sire (father)', f.sire)
      if (f.dam) await u.pick('Dam (mother)', f.dam)
      await p.getByRole('button', { name: 'Next: photo' }).click(); if (f.chip) await p.fill('[name=chip]', f.chip)
      if (f.height) { await p.fill('[name=height]', f.height); await p.fill('[name=measured]', f.measured) }; if (f.about) await p.fill('[name=about]', f.about); if (f.stud) await p.locator('label', { has: p.locator('[name=at_stud][value=yes]') }).click()
      if (f.photo) await p.setInputFiles('[name=photo]', f.photo)
      if (f.dna) { await p.locator('label', { has: p.locator('[name=dna][value=yes]') }).click(); if (f.dna !== true) await p.setInputFiles('[name=report]', f.dna) }
      await u.send('Add horse')
      return p.url().match(/horse\/(\d+)\?added/)?.[1]
    },
    async pick(label, x) {
      const box = p.locator('fieldset.pick', { hasText: label })
      if (x.new) { await box.getByRole('button', { name: 'Not in the list, add now' }).click(); await box.locator('input[name$=_name]').fill(x.new); if (x.owner) await box.locator('input[name$=_owner]').fill(x.owner); if (x.year) await box.locator('input[name$=_year]').fill(x.year); return }
      await box.locator('input[type=search]').fill(x.id ? 'MBR-' + x.id.padStart(4, '0') : x); await box.locator('li button', { hasText: x.id ? 'MBR-' + x.id.padStart(4, '0') : x }).first().click()
    },
    async answer(textIn, button) { await u.go('/approvals'); const b = p.locator('.ask', { hasText: textIn }).first(); await b.getByRole('button', { name: { Approve: /^(Approve|Yes, s?he is)$/, Reject: /^(Reject|No)$/ }[button] ?? button, exact: true }).click(); await b.waitFor({ state: 'detached' }) },
  }
  return u
}
let extra = 9000000500
/** Opens as many accounts as one internet address may in a day. The next one waits for admin. */
const crowd = async at => { for (let i = 0; i < 5; i++) { const u = await person(); await u.c.setExtraHTTPHeaders({ 'x-forwarded-for': at }); await u.register('Bheed Test', '', String(++extra)); await u.c.close() } }
// guest is an approved member without horses, who sees all that members see. out is not logged in.
const [admin, rohit, virat, guest, out] = await Promise.all([person(), person(), person(), person(), person()])
await admin.login(process.env.ADMIN_PHONE, process.env.ADMIN_PASSWORD)
check('admin logs in', (await admin.p.textContent('header')).includes('Admin'))
await rohit.register('Rohit Test', 'Rohit Stud', '9000000011'); await virat.register('Virat Test', 'Virat Stud', '9000000012')
check('an account with a code opens at once', !(await rohit.main()).includes('waiting for admin')); await admin.go('/approvals'); check('admin has nothing to approve', !(await admin.main()).includes('Rohit Test'))
await guest.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.19' }); await guest.register('Mehman Test', '', '9000000019'); await guest.c.route(/^https:..wa\.me/, r => r.fulfill({ status: 204 }))
/** Taps Message or Call and says where the buttons lead once the number has come. */
const reach = async (u, button = 'Message', where = '.proacts, .answer') => { await u.p.locator(where).first().getByRole('button', { name: button, exact: true }).click(); await u.p.locator('main a[href^="tel:"]').first().waitFor(); return { tel: await u.p.locator('main a[href^="tel:"]').first().getAttribute('href'), wa: await u.p.locator('main a[href^="https://wa.me/"]').first().getAttribute('href') } }

const old = await admin.add({ name: 'Old King', year: '1998', owner: 'Thakur Test', sire: { new: 'First Horse', year: '1988' } })
check('admin records an old bloodline as verified', (await admin.main()).includes('Stallion owner verified'))

const raja = await rohit.add({ name: 'Raja', born: '2015-03-01', sire: { id: old }, photo: jpg })
check('says that the horse was added', (await rohit.main()).includes('Raja has been added.'))
let t = await rohit.main()
check('own horse added; sire shows as not verified', t.includes('Rohit Stud') && t.includes('Old King') && t.includes('Stallion owner not verified'))
const img = await rohit.p.locator('.protop img').getAttribute('src'), photo = await (await guest.c.request.get(site + img)).body(), meta = await sharp(photo).metadata()
check('photo is public, small and without hidden details', meta.width <= 1600 && !meta.exif)
const mohini = await rohit.add({ name: 'Mohini', sex: 'female', born: '2016-04-01', colour: 'other', typed: 'Smoky cream' })
check('a colour can be typed', (await rohit.main()).includes('Smoky cream'))

const prabhas = await virat.add({ name: 'Prabhas', born: '2025-03-05', sire: { id: raja }, dam: { new: 'Rani', owner: 'Rahul Rai' } })
t = await virat.main()
check('names show at once with separate marks', ['Raja', 'Rani', 'Stallion owner not verified', 'Mare owner not verified'].every(x => t.includes(x)) && (await virat.part('details')).includes('DNA not verified'))
await guest.go('/horse/' + raja); t = await guest.main()
check('foal is in the results, marked', t.includes('Results: 1 foal') && t.includes('0 verified'))
await rohit.answer('Prabhas', 'Approve'); await guest.go('/horse/' + raja)
check('stallion owner verifies', (await guest.main()).includes('1 verified'))
await virat.go(`/horse/${prabhas}/edit`); check('a sire that its owner verified is for admin to change', (await virat.p.locator('.parentrows li').first().innerText()).includes('only admin can change') && await virat.p.locator('.parentrows').getByRole('link').count() === 1)
await virat.go(`/horse/${prabhas}/parent/sire`); await virat.pick('Sire (father)', { id: old }); await virat.send('Save'); check('also when the page is opened directly', (await virat.main()).includes('only admin can change')); await guest.go('/horse/' + prabhas); check('and the sire stays', (await guest.p.innerText('.marks')).includes('Raja'))

await rohit.go('/horse/' + raja); await rohit.tab('shows'); await rohit.p.getByText('Add a show record').click(); await rohit.p.fill('[name=show]', 'Test Show'); await rohit.p.fill('[name=year]', '2020'); await rohit.p.selectOption('[name=class]', 'Stallion'); await rohit.p.selectOption('[name=result]', 'First'); await rohit.p.getByRole('button', { name: 'Add show record', exact: true }).click(); await rohit.p.locator('.wins li').waitFor()
await guest.go('/horse/' + raja); check('show record starts as not verified', /First\s+Stallion[\s\S]*Not verified/.test(await guest.part('shows')))
await admin.answer('win this', 'Verify'); await guest.go('/horse/' + raja); check('admin verifies a show record', !(await guest.part('shows')).includes('Not verified'))
await virat.add({ name: 'No Report', born: '2024-01-01', dna: true })
check('DNA needs a report', (await virat.main()).includes('Attach the DNA report'))
check('typed values stay after a problem', await virat.p.inputValue('[name=name]') === 'No Report')
await virat.go(`/horse/${prabhas}/edit`); await virat.p.locator('form', { hasText: 'Attach a photo or PDF' }).locator('input[type=file]').setInputFiles(pdf); await virat.p.getByRole('button', { name: 'Send report' }).click(); await virat.p.getByRole('link', { name: 'Open report' }).waitFor()
const report = await virat.p.getByRole('link', { name: 'Open report' }).getAttribute('href')
check('everyone can open the report', (await guest.c.request.get(site + report)).ok() && (await rohit.c.request.get(site + report)).ok() && (await virat.c.request.get(site + report)).ok()); check('and is told so before', (await virat.main()).includes('Everyone can open the report. Cover phone numbers') && !(await virat.main()).includes('Only you and admin can open'))
await admin.answer('DNA report prove', 'DNA verified'); await guest.go('/horse/' + prabhas)
check('admin verifies DNA', (await guest.p.innerText('.proofs')).includes('DNA verified'))

await virat.add({ name: 'Raaja', year: '2015' })
check('likely duplicate is held', (await virat.main()).includes('Possible duplicate of Raja')); await guest.go('/?q=raaja')
check('held horse is not public', await guest.p.locator('.card').count() === 1)
await virat.add({ name: 'Chip One', born: '2020-01-01', chip: '356 0000 1234 5678' }); await virat.add({ name: 'Chip Two', born: '2021-01-01', chip: '356000012345678' })
check('same microchip is refused', (await virat.main()).includes('already belongs'))
await virat.add({ name: 'Too Soon', born: '2016-01-01', sire: { id: raja } })
check('parent that is too young is refused', (await virat.main()).includes('too young'))

const cover = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10)
await rohit.go(`/horse/${mohini}/foal`); await rohit.pick('In foal to', { id: raja }); await rohit.p.fill('[name=covered]', cover); await rohit.send('Send to stallion owner')
check('in foal shows a due date', (await rohit.main()).includes('Due about'))

await rohit.go(`/horse/${raja}/transfer`); await rohit.p.fill('[name=name]', 'Virat'); await rohit.p.fill('[name=phone]', '9000000012'); await rohit.p.fill('[name=sold]', new Date(Date.now() + 198e5).toISOString().slice(0, 10)); await rohit.send('Save the new owner')
await virat.answer('Accept Raja', 'Accept horse'); await guest.go('/horse/' + raja); t = await guest.main()
check('horse moves after acceptance, history stays', /Owner now[\s\S]{0,40}Virat Stud/.test(t) && /Ownership history[\s\S]*Rohit Stud/.test(t))
await virat.add({ name: 'Early', born: '2023-02-01', sire: { id: raja }, covered: '2022-02-20' })
await rohit.go('/approvals')
check('old owner still approves an earlier covering', (await rohit.main()).includes('Early'))
await rohit.go(`/horse/${raja}/edit`)
check('old owner cannot edit', (await rohit.main()).includes('Not found'))

await virat.p.goto(`${site}/horse/${prabhas}`); const rani = await virat.p.locator('.marks a', { hasText: 'Rani' }).getAttribute('href')
await admin.go(`${rani}/edit`); await admin.p.locator('label', { has: admin.p.locator('[name=breeder][value=same]') }).click(); await admin.p.locator('label', { has: admin.p.locator('[name=colour][value=bay]') }).click(); await admin.send('Save')
await rohit.go(rani); await rohit.p.getByRole('link', { name: 'Is this your horse?' }).click(); await rohit.p.getByRole('button', { name: 'This is my horse' }).click(); await rohit.p.getByText('claim is with admin').waitFor()
await admin.answer('Rani', 'Approve'); await rohit.go('/approvals')
check('claimed horse brings its approvals', (await rohit.main()).includes('Is Rani the dam of Prabhas'))
await guest.go(rani); check('the breeder joins together with the owner', /Breeder\s+[^(]*\(?(Rahul|Rohit)[^\n]*/.test(t = await guest.part('owner')) && !t.includes('not registered'))
await guest.go('/members'); check('members page is closed to guests', (await guest.main()).includes('Not found') && !(await guest.p.content()).includes('9000000011'))
await guest.go('/horse/' + raja); await guest.go('/horses'); await guest.p.locator('main .search input').first().fill('raaj'); await guest.p.locator('.hits a').first().waitFor(); await guest.p.keyboard.press('ArrowDown'); await guest.p.keyboard.press('Enter'); await guest.p.waitForURL('**/horse/' + raja)
check('instant search opens the horse', (await guest.p.innerText('h1')) === 'Raja')
await virat.go('/horse/' + prabhas); await virat.tab('bloodline'); const ask = await virat.p.getByRole('link', { name: 'Ask the owner on WhatsApp' }).getAttribute('href')
check('owner can be asked on WhatsApp', decodeURIComponent(ask).includes('/horse/' + prabhas))
await guest.go('/horse/' + raja); check('a number is private until its owner shows it', !(await guest.p.content()).includes('90000000'))

// Contact, place, covering charge, reports. Raja belongs to Virat by now.
await virat.go('/profile'); await virat.p.waitForFunction(() => document.querySelector('[name=taluka]').value === 'Pali'); check('the saved place is filled in', await virat.p.inputValue('[name=address]') === 'Pali')
await virat.where('Rajasthan', 'Jodhpur', 'Osian'); check('a new district empties the taluka', await virat.p.selectOption('[name=district]', 'Pali') && await virat.p.waitForFunction(() => document.querySelector('[name=taluka]').value === '').then(() => true)); await virat.where('Rajasthan', 'Pali', 'Pali', 'Virat Ki Dhani, near the lake')
await virat.p.getByRole('button', { name: 'Our bloodlines' }).click(); await virat.p.keyboard.type('Raja, and we help new owners.'); await virat.p.fill('[name=founded]', '1998'); await virat.p.fill('[name=map_url]', 'https://evil.example/maps')
await virat.p.check('[name=show]'); await virat.p.fill('[name=contact]', '98290 12345'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.getByText('Paste a Google Maps link').waitFor(); check('only a Google Maps link is taken', (await virat.main()).includes('Paste a Google Maps link') && (await virat.p.inputValue('[name=about]')).includes('Raja, and we'))
await virat.p.fill('[name=map_url]', 'https://maps.app.goo.gl/AbC123'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .ok').waitFor()
await virat.p.setInputFiles('[name=file]', jpg); await virat.p.getByRole('button', { name: 'Save photo' }).click(); await virat.p.locator('img.farmpic').waitFor(); await virat.go('/profile')
await virat.p.waitForFunction(() => document.querySelector('[name=taluka]').value); check('a typed address is kept', await virat.p.locator('[name=address]').inputValue() === 'Virat Ki Dhani, near the lake' && await virat.p.inputValue('[name=taluka]') === 'Pali'); check('the page says what is ready', (await virat.main()).includes('is complete'))
const farmUrl = await virat.p.getByRole('link', { name: 'See my page' }).getAttribute('href'); await guest.go(farmUrl); t = await guest.main()
check('farm page tells its story', ['Virat Stud', 'since 1998', 'Virat Ki Dhani, near the lake, Pali, Rajasthan', 'Raja, and we help'].every(x => t.includes(x)) && await guest.p.evaluate(() => document.querySelector('.protop img').naturalWidth > 0) && await guest.p.getByRole('link', { name: 'Way to the farm' }).count() === 1)
// Only the state is required, and who made the entry is shown.
await virat.go('/profile'); await virat.p.waitForFunction(() => document.querySelector('[name=taluka]').value === 'Pali'); await virat.p.selectOption('[name=state]', 'Gujarat'); await virat.p.waitForFunction(() => document.querySelector('[name=district]').value === ''); await virat.p.fill('[name=address]', ''); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .ok').waitFor()
await guest.go(farmUrl); t = await guest.main(); check('a state alone is enough for a farm', t.includes('Gujarat') && !t.includes('Pali'))
await guest.go('/farms?state=Gujarat'); check('a state without a district gives no empty choice', (await guest.main()).includes('Virat Stud') && await guest.p.locator('main select[name=district] option').evaluateAll(o => o.every(x => x.textContent)))
await virat.go('/profile'); await virat.p.waitForFunction(() => document.querySelector('[name=state]').value === 'Gujarat'); await virat.p.selectOption('[name=state]', ''); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); check('the state itself is required', await virat.p.locator('[name=state]').evaluate(e => !e.validity.valid))
await virat.where('Rajasthan', 'Pali', 'Pali', 'Virat Ki Dhani, near the lake'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .ok').waitFor()
await guest.go('/horse/' + old); check('a horse from admin has the tag', /^Uploaded by admin$/m.test(await guest.p.locator('.bio').innerText()) && (await guest.part('owner')).includes('Uploaded by admin')); await guest.go('/horse/' + raja); check('a horse from a member has no such tag', !(await guest.main()).includes('Uploaded by admin'))
await guest.go('/farms'); await guest.p.selectOption('main select', 'Rajasthan'); await guest.p.waitForURL('**/farms?state=Rajasthan'); check('farms by state', (await guest.main()).includes('Virat Stud'))
// Profiles
const profileCover = async u => (await u.p.locator('.cover img').getAttribute('src'))
const coverPhoto = () => virat.p.locator('#photos figure:has(.iscover) img').getAttribute('src')
await virat.go(`/horse/${raja}/edit`); const first = await coverPhoto(); await virat.p.locator('#photos .addany input[type=file]').setInputFiles(jpg); await virat.p.locator('#photos').getByRole('button', { name: 'Add photo' }).click(); await virat.p.locator('#photos figure').nth(1).waitFor()
check('the first photo stays the cover', await coverPhoto() === first)
await virat.p.getByRole('button', { name: 'Make cover' }).click(); await virat.p.waitForFunction(s => document.querySelector('#photos figure:has(.iscover) img').getAttribute('src') !== s, first); check('another photo can be the cover', await virat.p.locator('.iscover').count() === 1)
await virat.go('/horse/' + raja); check('photos are removed only on the edit page', !(await virat.part('photos')).includes('Remove') && await virat.p.locator('#photos>section form').count() === 0)
check('the owner has one Edit button', await virat.p.locator('.proacts a', { hasText: 'Edit' }).count() === 1); await virat.go(`/horse/${raja}/edit`); t = await virat.main(); check('and every tool on that page', ['Change owner', 'Covering register', 'Available for stud service?', 'DNA report', 'Remove this horse'].every(x => t.includes(x)))
await guest.p.setViewportSize({ width: 390, height: 844 }); await guest.go('/horse/' + raja); check('visitors see no tools', await guest.p.locator('main a', { hasText: 'Edit' }).count() === 0)
const second = await profileCover(guest); check('the cover comes first, the others below it', second && !first.startsWith(second) && await guest.p.locator('#photos .tile').count() === 1)
await guest.p.locator('a.cover').click(); await guest.p.locator('.viewer[open]').waitFor(); check('a tap opens the photo full screen', await guest.p.locator('.viewer').evaluate(x => x.getBoundingClientRect().height === innerHeight && x.getBoundingClientRect().width === innerWidth) && (await guest.p.innerText('.viewer .nth')) === '1 / 2')
await guest.p.locator('.viewer .gallery').evaluate(x => x.scrollTo({ left: x.clientWidth, behavior: 'instant' })); await guest.p.waitForFunction(() => document.querySelector('.viewer .nth').textContent === '2 / 2'); await guest.p.getByRole('button', { name: 'Close' }).click(); await guest.p.locator('.viewer[open]').waitFor({ state: 'detached' })
await guest.p.locator('#photos .tile').click(); await guest.p.waitForFunction(() => document.querySelector('.viewer .nth')?.textContent === '2 / 2'); await guest.p.keyboard.press('Escape'); await guest.p.waitForFunction(() => !document.querySelector('.viewer').open); check('a small photo opens at its own place, and back closes it', true)
await guest.p.locator('.jump a', { hasText: 'Foals' }).click(); await guest.p.waitForFunction(() => document.querySelector('.jump [aria-current]')?.textContent === 'Foals')
check('the part links stay in view and the title is not covered', await guest.p.evaluate(() => { const bar = document.querySelector('.jump').getBoundingClientRect(), h = document.querySelector('#results h2').getBoundingClientRect(); return bar.top >= 0 && h.top >= bar.bottom - 1 && h.bottom < innerHeight }))
await guest.go('/horse/' + raja); check('message and the parts are in the first view of a phone', await guest.p.evaluate(() => { const b = [...document.querySelectorAll('.proacts button')].find(x => x.textContent === 'Message').getBoundingClientRect(), tabs = document.querySelector('.tabs').getBoundingClientRect(); return scrollY === 0 && b.bottom <= tabs.top }))
check('the first message names the horse and the site', await reach(guest).then(({ wa: x }) => { const m = new URL(x).searchParams.get('text'); return m.includes('Raja on Marwari Studbook') && m.endsWith('/horse/' + raja) }))
await guest.p.locator('.protop a', { hasText: 'Foal' }).click(); await guest.p.locator('#results').waitFor(); check('the number of foals opens them, one tab at a time', await guest.p.locator('.tabpart:visible').count() === 1 && guest.p.url().endsWith('#results') && /(Sire|Dam) /.test(await guest.p.locator('#results .tile').first().innerText().then(x => x + ' Dam ')))
await guest.p.locator('#results .tile').first().click(); await guest.p.waitForURL(x => !x.pathname.endsWith('/' + raja)); await guest.p.goBack(); await guest.p.locator('#results').waitFor(); check('back returns to the open tab', await guest.p.locator('.jump [aria-current]').innerText() === 'Foals')
await guest.go('/'); await guest.go(`/horse/${raja}?foals=all#owner`); await guest.p.locator('#owner').waitFor(); check('a link can open a tab, and the farm can be followed there', await guest.p.locator('#owner .keeper .btn', { hasText: 'Follow' }).count() === 1)
await guest.tab('bloodline'); check('the bloodline has its size when its tab opens', await guest.p.locator('#bloodline .scroll').evaluate(e => e.clientHeight > 100))
check('the bloodline and the foals are in the page for search engines', await guest.c.request.get(site + '/horse/' + raja).then(x => x.text()).then(x => x.includes('Old King') && x.includes('Results: ')))
// Height
const tall = await virat.add({ name: 'Uncha', born: '2018-02-02', height: '68.5"', measured: '2024-11-20' }); await guest.go('/horse/' + tall); t = await guest.main()
check('height in inches and centimetres, with its date', t.includes('68.5 inches (174 cm)') && t.includes('Measured on 20 Nov 2024'))
await guest.go('/?height=66-&height=58-60'); check('filter by several heights', await guest.p.locator('.card').count() === 1 && (await guest.main()).includes('Uncha')); await guest.go('/?height=58-60'); check('other heights are left out', await guest.p.locator('.card').count() === 0)
await virat.go(`/horse/${tall}/edit`); await virat.p.fill('[name=height]', '168'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .err').waitFor(); check('an impossible height is refused', (await virat.main()).includes('from 20 to 80'))
// Five photos, also from a page that was opened before the fifth
await virat.go(`/horse/${raja}/edit`); const late = await virat.c.newPage(); await late.goto(`${site}/horse/${raja}/edit`)
for (let n = 3; n <= 5; n++) { await virat.p.locator('#photos .addany input[type=file]').setInputFiles(jpg); await virat.p.locator('#photos').getByRole('button', { name: 'Add photo' }).click(); await virat.p.locator('#photos figure').nth(n - 1).waitFor() }
check('five photos fill the horse', await virat.p.locator('#photos input[type=file]').count() === 0 && (await virat.p.innerText('#photos h2')).includes('5 / 5'))
await late.locator('#photos .addany input[type=file]').setInputFiles(jpg); await late.locator('#photos').getByRole('button', { name: 'Add photo' }).click(); await late.locator('#photos .err').waitFor(); check('a sixth photo is refused', (await late.innerText('#photos')).includes('5 photos')); await late.close()
const was = await coverPhoto(); await virat.p.locator('#photos figure').first().getByRole('button', { name: 'Remove', exact: true }).click(); await virat.p.locator('.confirm[open]').getByRole('button', { name: 'Cancel' }).click(); check('removing asks first', await virat.p.locator('#photos figure').count() === 5)
await virat.p.locator('#photos figure').first().getByRole('button', { name: 'Remove', exact: true }).click(); await virat.p.locator('.confirm[open]').getByRole('button', { name: 'Yes, remove' }).click(); await virat.p.locator('#photos figure').nth(4).waitFor({ state: 'detached' }); check('without its cover, another photo takes the place', await coverPhoto() !== was && await virat.p.locator('.iscover').count() === 1)
await guest.go('/horse/' + raja); check('no number is in the page before a tap', !(await guest.p.content()).includes('9829012345')); { const caller = await person(); await caller.login('9000000019'); await caller.go('/horse/' + raja); /* The test browser takes no more clicks on a page that opened the phone, so this is another one. */ await caller.tab('owner'); check('a tap opens the chosen number only', (await reach(caller, 'Call', '.callrow')).tel === 'tel:+919829012345' && !(await caller.p.content()).includes('90000000')); await caller.c.close() }
await virat.go(`/horse/${raja}/stud`); check('the old address leads to the edit page', new URL(virat.p.url()).pathname.endsWith('/edit')); await virat.p.locator('label', { has: virat.p.locator('[name=at_stud][value=yes]') }).click(); await virat.p.fill('[name=fee]', 'abc'); await virat.send('Save'); check('a wrong charge is refused', (await virat.main()).includes('in rupees'))
await virat.p.fill('[name=fee]', '₹ 25,000'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.waitForURL('**/horse/' + raja)
await guest.go('/horse/' + raja); check('covering charge is public', (await guest.main()).includes('₹25,000')); await guest.go('/?stud=1'); check('at stud filter', await guest.p.locator('.card').count() === 1)
await rohit.go(`/horse/${raja}/edit`); check('only the owner sets the charge', (await rohit.main()).includes('Not found'))
// Filters and geldings.
await guest.go('/horses'); await guest.p.getByRole('button', { name: 'Filters' }).click(); const tap = text => guest.p.locator('.sheet label', { hasText: text }).first().click(), shown = () => guest.p.locator('.card').count()
for (const x of ['Rajasthan', 'Pali', 'Available for stud service', 'Stallions', 'Colts']) await tap(x); await guest.p.getByRole('button', { name: 'Show horses' }).click(); await guest.p.waitForURL('**/horses?type=stallion&type=colt&state=Rajasthan&district=Pali%2C+Rajasthan&stud=1'); t = await guest.main()
check('filters combine and show a count', t.includes('1 horse') && await guest.p.locator('.card').count() === 1 && t.includes('Pali, Rajasthan'))
await guest.p.getByRole('link', { name: 'Remove filter Available for stud service' }).click(); await guest.p.waitForURL(u => !u.search.includes('stud')); await guest.p.getByRole('link', { name: 'All', exact: true }).click(); await guest.p.waitForURL(u => !u.search.includes('type')); check('filters can be taken away', await shown() > 1)
{ const n = async q => { await guest.go('/?' + q); return shown() }, one = [await n('type=stallion'), await n('type=mare'), await n('type=filly')]; check('several types add up', await n('type=stallion&type=mare&type=filly') === one[0] + one[1] + one[2] && one.filter(Boolean).length > 1)
  const ages = [await n('age=4-10'), await n('age=10-16')]; check('several ages add up', await n('age=4-10&age=10-16') === ages[0] + ages[1] && ages[0] > 0)
  await guest.go('/?type=stallion'); await guest.p.locator('.filters a', { hasText: 'Mares' }).click(); await guest.p.waitForURL('**/horses?type=stallion&type=mare'); check('the type buttons add up too', await guest.p.locator('.filters [aria-current]').count() === 2) }
await guest.go('/?state=Gujarat'); check('filters with no horse say so', (await guest.main()).includes('No horse matches this'))
const gelding = await virat.add({ name: 'Quiet One', sex: 'gelding', born: '2016-03-03' }); await guest.go('/?type=gelding'); check('gelding has its own list', await guest.p.locator('.card').count() === 1 && (await guest.main()).includes('Gelding'))
await virat.go('/horse/' + gelding); t = await virat.main(); await virat.go(`/horse/${gelding}/edit`); check('gelding cannot be put at stud', t.includes('Gelding') && !/\bmale\b/i.test(t) && !await virat.p.locator('.forstud').isVisible()); await virat.p.locator('label', { has: virat.p.locator('[name=type][value=stallion]') }).click(); check('stud service shows once stallion is chosen', await virat.p.locator('.forstud').isVisible())
await virat.go('/add'); check('five types, none chosen in advance', await virat.p.locator('[name=type]').count() === 5 && await virat.p.locator('[name=type]:checked').count() === 0)
// Stud service and a description, given while adding.
await virat.go('/add'); await virat.p.locator('label', { has: virat.p.locator('[value=mare]') }).first().click(); check('stud service is not asked for a mare', await virat.p.locator('.forstud').evaluate(e => getComputedStyle(e).display) === 'none')
const story = 'Calm to handle.\n' + 'x'.repeat(1983), colt = await virat.add({ name: 'Bold One', sex: 'male', born: new Date(Date.now() - 1000 * 864e5).toISOString().slice(0, 10), about: story, stud: true }); await guest.go('/horse/' + colt); t = await guest.main()
check('a colt can be offered with no charge, and has a description', t.includes('Colt') && t.includes('Available for stud service') && t.includes('Ask the owner') && t.includes('Calm to handle.') && t.includes('x'.repeat(1983)))
await virat.add({ name: 'Young One', sex: 'female', born: '2020-02-02', sire: { id: raja } })
await rohit.go('/horse/' + raja); await rohit.tab('details'); await rohit.p.getByText('Report a mistake').click(); await rohit.p.selectOption('[name=reason]', 'Wrong photo'); await rohit.p.getByRole('button', { name: 'Send to admin' }).click(); await rohit.p.getByText('Admin will check this record').waitFor()
await admin.answer('Wrong photo', 'Dealt with'); check('report reaches admin', true)
// Email login
const mira = await person(), asha = await person(), leave = u => u.c.clearCookies()
await mira.go('/register'); check('no password is asked', await mira.p.locator('[name=password]').count() === 0); await mira.code('Mira@Example.com'.toLowerCase(), '000000x'); check('a code has 6 digits', (await mira.main()).includes('6 digits'))
const real = /Your code is (\d{6})/.exec(letters.get('mira@example.com'))[1], bad = real === '111111' ? '222222' : '111111'
await mira.p.fill('[name=code]', bad); await mira.p.getByRole('button', { name: 'Continue', exact: true }).click(); await mira.p.getByText('This code is not right').waitFor(); check('a wrong code is refused', true)
await mira.p.fill('[name=code]', real.slice(0, 3) + ' ' + real.slice(3)); await mira.p.getByRole('button', { name: 'Continue', exact: true }).click(); await mira.p.waitForURL('**/register/details'); check('the right one leads on', (await mira.main()).includes('mira@example.com is confirmed'))
await mira.where('Rajasthan', 'Pali', 'Pali', 'Pali'); await mira.p.fill('[name=name]', 'Mira Test'); await mira.p.fill('[name=phone]', '9000000011'); await mira.send('Register'); check('a number in use is refused', (await mira.main()).includes('already has an account')); await mira.p.fill('[name=phone]', '9000000013'); await mira.send('Register')
await leave(mira); await mira.go('/login'); await mira.code('mira@example.com'); check('log in with a code', (await mira.p.textContent('header')).includes('Mira'))
{ const guess = await person(); await guess.go('/login'); const code = await guess.code('mira@example.com', bad); for (let i = 0; i < 4; i++) { await guess.p.fill('[name=code]', bad); await guess.p.getByRole('button', { name: 'Continue', exact: true }).click(); await guess.p.waitForLoadState('networkidle') }
  await guess.p.fill('[name=code]', code); await guess.p.getByRole('button', { name: 'Continue', exact: true }).click(); await guess.p.waitForLoadState('networkidle'); await guess.go('/settings'); check('five wrong tries end a code', guess.p.url().endsWith('/login')); await guess.c.close() }
if (process.env.GOOGLE_TEST_URL) { // a stand-in for Google, started next to the site
  const google = async (u, sub, email) => { await u.c.addCookies([{ name: 'as', value: encodeURIComponent(JSON.stringify({ sub, email, name: 'Asha G' })), url: process.env.GOOGLE_TEST_URL }]); await u.p.getByRole('link', { name: /Google/ }).click(); await u.p.waitForURL(x => x.href.startsWith(site) && !x.pathname.startsWith('/auth')); await u.p.waitForLoadState() }
  await asha.go('/login'); await google(asha, 'g-1', 'asha@example.com'); check('new Google person finishes registering', asha.p.url().endsWith('/register/details') && await asha.p.inputValue('[name=name]') === 'Asha G')
  await asha.where('Rajasthan', 'Pali', 'Pali', 'Pali'); await asha.p.fill('[name=phone]', '9000000013'); await asha.send('Register'); check('Google cannot take over a number in use', (await asha.main()).includes('already has an account'))
  await asha.p.fill('[name=phone]', '9000000014'); await asha.p.getByRole('button', { name: 'Register', exact: true }).click(); await asha.p.waitForURL(site + '/'); check('registered with Google, open at once', !(await asha.main()).includes('waiting for admin'))
  await leave(asha); await asha.go('/login'); await google(asha, 'g-1', 'changed@example.com'); check('Google login finds the member again', (await asha.p.textContent('header')).includes('Asha'))
  await leave(asha); await asha.login('9000000014', 'password-1'); check('a Google member is told to use Google', (await asha.main()).includes('has no password'))
  await mira.go('/settings'); await google(mira, 'g-1', 'x@example.com'); check('one Google account, one member', (await mira.main()).includes('already connected to another'))
  await google(mira, 'g-2', 'mira2@example.com'); check('Google connects to an old account', (await mira.main()).includes('Connected.')); await leave(asha); await asha.go('/login'); await asha.code('asha@example.com'); check('one account for Google and a code', (await asha.p.textContent('header')).includes('Asha'))
  await leave(mira); await mira.go('/login'); await google(mira, 'g-3', 'mira@example.com'); check('another Google account gets nothing by the address', mira.p.url().endsWith('/register/details')); await leave(mira); await mira.go('/login'); await google(mira, 'g-4', '9000000012@example.com'); check('Google opens the account made with a code', (await mira.p.textContent('header')).includes('Virat')); await leave(mira)
  if (process.env.GOOGLE_ONLY_URL) { // the same site and database, without codes by email
    const only = process.env.GOOGLE_ONLY_URL, u = await person(), text = () => u.p.innerText('main')
    await u.p.goto(only + '/register'); check('only Google is offered to join', await u.p.locator('main .google').count() === 1 && await u.p.locator('main form').count() === 0)
    await u.p.goto(only + '/login'); check('and to log in', await u.p.locator('main [name=email]').count() === 0 && !await u.p.locator('[name=password]').isVisible())
    await u.p.getByText('I have a password').click(); await u.p.fill('[name=login]', process.env.ADMIN_PHONE); await u.p.fill('[name=password]', process.env.ADMIN_PASSWORD); await u.p.getByRole('button', { name: 'Log in', exact: true }).click(); await u.p.waitForURL(only + '/'); await u.p.goto(only + '/notifications'); check('a password still works, and a second way is offered', (await text()).includes('Add a second way to log in'))
    await u.p.goto(only + '/settings'); check('Settings offers Google and no code', (await text()).includes('Connect Google') && !(await text()).includes('Add your email')); await leave(u)
    await u.c.addCookies([{ name: 'as', value: encodeURIComponent(JSON.stringify({ sub: 'g-9', email: 'sirf@example.com', name: 'Sirf Google' })), url: process.env.GOOGLE_TEST_URL }]); await u.p.goto(only + '/register'); await u.p.locator('main .google').click(); await u.p.waitForURL(only + '/register/details')
    await u.where('Rajasthan', 'Pali', 'Pali', 'Pali'); await u.p.fill('[name=phone]', '9000000098'); await u.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.98' }); await u.p.getByRole('button', { name: 'Register', exact: true }).click(); await u.p.waitForURL(only + '/'); check('a Google member is in at once', !(await text()).includes('waiting for admin') && !(await text()).includes('Connect Google')); await u.c.close()
  }
  const at = site + '/auth/google/callback?code=x&state='; await guest.p.goto(at + 'made-up'); check('a login nobody started is refused', guest.p.url().includes('google=failed'))
}
for (const path of ['/', '/farms', '/horse/' + prabhas, '/login', '/?q=raja', '/farm/3']) { await guest.p.setViewportSize({ width: 360, height: 800 }); await guest.go(path); check('fits a small phone ' + path, await guest.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) }
for (const old of ['/near', '/match']) { await guest.go(old); check('an old link opens the horses ' + old, new URL(guest.p.url()).pathname === '/horses') }
// The bar at the bottom of a phone, and the links in the footer
for (const [who, u, tabs] of [['member', virat, [['Home', '/'], ['Add', '/add'], [/^Approvals/, '/approvals'], ['Settings', '/settings']]], ['visitor', out, [['Home', '/'], ['Join', '/register'], ['Farms', '/farms'], ['Log in', '/login']]]]) {
  await u.go('/privacy'); if (who === 'visitor') { await u.p.locator('.tabs button').click(); check(`${who}: bottom Search opens`, await u.p.locator('dialog[open] input').first().isVisible()); await u.p.keyboard.press('Escape') } else { await u.p.locator('.tabs').getByRole('link', { name: 'Search' }).click(); await u.p.waitForURL('**/horses'); check(`${who}: bottom Search opens`, await u.p.locator('main input[type=search]').isVisible()) }
  for (const [bar, links] of [['.tabs', tabs], ...who === 'member' ? [] : [['footer', [['Stud farms', '/farms'], ['Terms', '/terms'], ['Privacy', '/privacy']]]]]) for (const [name, path] of links) {
    await u.go(path === '/privacy' ? '/farms' : '/privacy'); await u.p.locator(bar).getByRole('link', { name, exact: typeof name === 'string' }).click()
    const ok = await u.p.waitForURL(x => x.pathname === path).then(() => u.p.locator('main h1').first().waitFor()).then(() => true, () => false); check(`${who}: ${bar} ${name} opens its page`, ok) }
}
// Mistakes can be corrected.
const wrong = await virat.add({ name: 'Veer Toofan', sex: 'female', born: '2018-04-04', sire: { id: raja } })
await guest.go('/?q=vir+tufan'); check('a name spelled by ear is found', (await guest.main()).includes('Similar names') && (await guest.main()).includes('Veer Toofan'))
await virat.go(`/horse/${wrong}/edit`); await virat.p.locator('label', { has: virat.p.locator('[name=type][value=stallion]') }).click(); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.waitForURL('**/horse/' + wrong); check('a wrong type can be corrected', (await virat.p.innerText('.what')).startsWith('Stallion '))
await virat.go(`/horse/${wrong}/edit`); await virat.p.locator('.parentrows').getByRole('link', { name: 'Change Sire' }).click(); await virat.p.waitForURL('**/parent/sire'); check('the page names the present sire', (await virat.main()).includes('Change the sire of Veer Toofan') && (await virat.main()).includes('Recorded now: Raja'))
await virat.pick('Sire (father)', { id: old }); await virat.send('Save'); t = await virat.main(); check('a sire is changed in one step', (await virat.p.innerText('.marks')).includes('Old King') && !(await virat.p.innerText('.marks')).includes('Raja') && t.includes('Sire removed: Raja') && t.includes('Sire named: Old King'))
await virat.go(`/horse/${wrong}/parent/sire`); await virat.pick('Sire (father)', { id: raja }); await virat.send('Save'); await virat.tab('bloodline'); await virat.p.getByRole('button', { name: 'Remove Raja' }).click(); await virat.p.locator('.confirm[open]').getByRole('button', { name: 'Yes, remove' }).click(); await virat.p.getByText('Sire not recorded').first().waitFor(); check('a wrong sire can be taken away', true)
await virat.go(`/horse/${raja}/edit`); await virat.p.getByText('Remove this horse').click(); await virat.p.getByText('Yes, remove Raja').click(); await virat.p.locator('.report').getByRole('button', { name: 'Remove', exact: true }).click(); await virat.p.locator('main .err').waitFor(); check('a horse with foals stays', (await virat.main()).includes('has foals'))
await rohit.go(`/horse/${wrong}/edit`); check('only the owner can remove a horse', (await rohit.main()).includes('Not found'))
await virat.go(`/horse/${wrong}/edit`); await virat.p.getByText('Remove this horse').click(); await virat.p.getByText('Yes, remove Veer').click(); await virat.p.locator('.report').getByRole('button', { name: 'Remove', exact: true }).click(); await virat.p.waitForURL('**/farm/*'); await guest.go('/horse/' + wrong); check('a horse listed by mistake can be removed', (await guest.main()).includes('Not found'))
// Settings
{ // Admin helps somebody who cannot open their email: a password, set after a call.
  await admin.go('/members?q=9000000012'); await admin.p.locator('.members a').first().click(); await admin.p.locator('#manage summary', { hasText: 'Set a new password' }).click(); const f = admin.p.locator('#manage form', { has: admin.p.locator('[name=password]') }); await f.locator('[name=password]').fill('password-1'); await f.locator('button').click(); await admin.p.getByText('New password set.').first().waitFor()
  await virat.go('/settings'); check('a new password from admin logs out everywhere', virat.p.url().endsWith('/login')); await virat.login('9000000012', 'password-1')
}
await virat.go('/privacy'); await virat.p.locator('.tabs a[href="/settings"]').click(); await virat.p.waitForURL('**/settings'); t = await virat.main(); check('Settings has it all in one place', ['Virat Stud', 'My details', 'Members can see 9829012345', 'Language', 'Change password', 'Log out'].every(x => t.includes(x)))
const elsewhere = await person(); await elsewhere.login('9000000012', 'password-1'); await virat.p.getByText('Change password').click(); await virat.p.fill('[name=old]', 'wrong-pass'); await virat.p.fill('[name=password]', 'new-password-9'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .err').waitFor(); check('a new password needs the present one', (await virat.main()).includes('present password is not right'))
await virat.p.fill('[name=old]', 'password-1'); await virat.p.fill('[name=password]', 'new-password-9'); await virat.p.getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main .ok', { hasText: 'Password saved' }).waitFor(); await elsewhere.go('/settings'); await virat.go('/settings'); check('a new password logs out other phones only', elsewhere.p.url().includes('/login') && virat.p.url().endsWith('/settings'))
// Questions about a bloodline
const askIt = async q => { await guest.p.fill('.ask [name=q]', q); await guest.p.locator('.ask form button:not(.mic)').click(); await guest.p.waitForFunction(q => new URL(location.href).searchParams.get('q') === q && document.querySelector('.answer'), q); return guest.p.locator('.answer').innerText() }
// Owner and breeder are separate.
const homebred = await virat.add({ name: 'Homebred Heer', sex: 'female', born: '2016-04-02', bred: 'same' }); const facts = async id => { await guest.go('/horse/' + id); return (await guest.part('details') + ' ' + await guest.part('owner')).replace(/\s+/g, ' ') }
check('the owner can be the breeder', /Breeder Virat|Breeder .*\(Virat/.test(await facts(homebred))); const bought = await virat.add({ name: 'Kharida Kesar', sex: 'female', born: '2017-04-02', breeder: 'Thakur Moolsingh' }); check('or someone else, by name', (await facts(bought)).includes('Breeder Thakur Moolsingh'))
await virat.go(`/horse/${bought}/edit`); check('the edit form remembers the breeder', await virat.p.inputValue('[name=breeder_name]') === 'Thakur Moolsingh'); await virat.send('Save'); check('and saving keeps it', (await facts(bought)).includes('Breeder Thakur Moolsingh'))
await virat.go(`/horse/${bought}/edit`); await virat.p.locator('label', { has: virat.p.locator('[name=breeder][value=unknown]') }).click(); await virat.send('Save'); check('and it can be cleared', (await facts(bought)).includes('Breeder Not known'))
// A horse can be somewhere else than its owner.
await virat.go(`/horse/${homebred}/edit`); await virat.where('Gujarat', 'Kachchh', 'Bhuj', 'Near the lake'); await virat.send('Save'); check('a horse has its own location', (await facts(homebred)).includes('Location Near the lake, '))
await guest.go('/?state=Gujarat'); check('and is found there', (await guest.main()).includes('Homebred Heer')); await guest.go('/?state=Rajasthan&type=mare'); t = await guest.main(); check('not at the place of its owner', t.includes('Kharida Kesar') && !t.includes('Homebred Heer'))
check('the assistant knows it too', (await (async () => { await guest.go('/ask?q=' + encodeURIComponent('Homebred Heer kahan hai')); return guest.main() })()).includes('Bhuj')); await virat.go(`/horse/${homebred}/edit`); await virat.p.locator('[name=taluka]').filter({ hasText: 'Bhuj' }).waitFor(); check('the form remembers it', await virat.p.inputValue('[name=address]') === 'Near the lake' && await virat.p.inputValue('[name=taluka]') === 'Bhuj')
// A sale to somebody who has not joined yet.
const owned = async () => { await guest.go('/horse/' + homebred); return guest.main() }
const sell = async on => { await virat.go(`/horse/${homebred}/transfer`); for (const [k, v] of Object.entries({ name: 'Kishan Rathore', phone: '9000000077', sold: on })) await virat.p.fill(`[name=${k}]`, v); await virat.send('Save the new owner') }
await rohit.add({ name: 'Late Foal', born: '2024-08-01', dam: { id: homebred } }); await virat.go('/approvals'); check('the owner is asked about a foal', (await virat.main()).includes('Late Foal'))
await sell('2015-01-01'); check('a sale before the birth is refused', (await virat.main()).includes('before the birth'))
await sell('2024-05-01'); check('the seller can invite the buyer', (await virat.p.locator('main a', { hasText: 'Invite on WhatsApp' }).getAttribute('href')).startsWith('https://wa.me/919000000077')); check('the horse is in the name of the buyer', /Owner now[\s\S]{0,40}Kishan Rathore/.test(await owned()))
t = await guest.p.content(); check('the number of the buyer is not public', !t.includes('9000000077')); check('both owners are in the history, with the date', /Virat[\s\S]*1 May 2024|1 May 2024[\s\S]*Virat/.test(await guest.part('owner')))
await virat.go('/approvals'); check('a foal born after the sale is no longer asked of the seller', !(await virat.main()).includes('Late Foal'))
await virat.go('/horse/' + homebred); await virat.p.getByRole('button', { name: 'Undo the sale', exact: true }).click(); await virat.p.getByRole('button', { name: 'Yes, undo' }).click(); await virat.p.getByRole('button', { name: 'Undo the sale', exact: true }).waitFor({ state: 'detached' }); check('a mistaken sale can be undone', /Owner now[\s\S]{0,40}Virat Stud/.test(await owned()))
await virat.go('/approvals'); check('and the question comes back', (await virat.main()).includes('Late Foal')); await sell('2024-05-01')
const kishan = await person(); await kishan.register('Kishan Rathore', 'Rathore Stud', '9000000077'); await kishan.answer('Accept Homebred Heer', 'Accept horse'); await guest.go('/horse/' + homebred); check('an unchecked number does not get the horse at once', !(await guest.part('owner')).includes('Rathore Stud')); await admin.answer('Kishan Rathore', 'Approve')
check('a sold horse is at the place of the new owner', !(await facts(homebred)).includes('Near the lake')); check('the buyer joins and takes the horse', /Owner now[\s\S]{0,40}Rathore Stud/.test(await owned())); await kishan.go('/approvals'); check('and confirms its later foals', (await kishan.main()).includes('Late Foal'))
await kishan.go('/'); check('home picks a relative of an own horse and says why', /Picked for you[\s\S]*Late Foal[\s\S]*Foal of Homebred Heer/.test(await kishan.main()))
await virat.go(`/horse/${homebred}/transfer`); check('the seller can no longer change it', (await virat.main()).includes('Not found'))
// Bloodline: fits a phone, and two fingers or the buttons change its size.
await guest.go('/horse/' + prabhas); await guest.tab('bloodline')
const tree = () => guest.p.evaluate(() => { const box = document.querySelector('.scroll'), marks = [...document.querySelectorAll('.node small')]; return { over: box.scrollWidth - box.clientWidth, width: document.querySelector('.tree').offsetWidth, mark: Math.max(...marks.map(m => m.offsetHeight)) } })
const flat = await tree(); check('the bloodline fits the width of a phone', flat.over <= 0); check('its marks are plain text, not boxes', flat.mark < 60)
check('every horse in it has a picture and an arrow', await guest.p.evaluate(() => { const all = [...document.querySelectorAll('.tree a')]; return all.length > 1 && all.every(a => a.querySelector('.kinpic img')?.offsetWidth > 20 && a.querySelector('.kingo svg')) })); check('inbreeding is not shown', !/inbreeding|both sides/i.test(await guest.main()))
await guest.p.getByRole('button', { name: 'Zoom in' }).click(); check('Zoom in makes it larger', (await tree()).width > flat.width * 1.2)
await guest.p.getByRole('button', { name: 'Fit to screen' }).click(); check('and it fits again', (await tree()).width === flat.width)
const touch = await guest.c.newCDPSession(guest.p), fingers = d => [{ x: 195 - d, y: 400, id: 0 }, { x: 195 + d, y: 400, id: 1 }]
await guest.p.locator('.tree').evaluate(e => scrollBy({ top: e.getBoundingClientRect().top - 380, behavior: 'instant' }))
await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40) }); for (const d of [50, 60, 70, 80]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(d) })
await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await guest.p.waitForFunction(w => document.querySelector('.tree').offsetWidth > w * 1.5, flat.width, { timeout: 5000 }); check('two fingers make it larger', true)
// The whole bloodline is on the page: no window of its own to scroll down in, no generations to choose.
check('a large bloodline is shown in full', await guest.p.evaluate(() => { const e = document.querySelector('.scroll'); return e.scrollHeight <= e.clientHeight + 1 })); check('there are no generations to choose', !await guest.p.locator('.ped').getByText('Generations', { exact: true }).count())
await guest.go('/'); await guest.p.locator('.homehead a[href="/ask"]').click(); await guest.p.waitForURL('**/ask')
t = await askIt('Prabhas ka baap kaun hai?'); check('the assistant names the sire in Hinglish, with its mark', t.includes('Prabhas ka baap Raja hai.') && /[Vv]erified/.test(t))
check('and in English', (await askIt('Who is the dam of Prabhas?')).includes("Prabhas's dam is Rani."))
await guest.p.locator('.ask .chip', { hasText: 'Its sire?' }).click(); await guest.p.locator('.say', { hasText: "Prabhas's sire is Raja." }).waitFor(); check('a next question knows the horse', true)
t = await askIt('Prabhas aur Raja ka rishta'); check('and the relation both ways', t.includes('Prabhas, Raja ka beta hai'))
check('a wrong name is not guessed', (await askIt('Zorawarkhan ka baap')).includes('nahi mila'))
check('other subjects are refused', (await askIt('aaj mausam kaisa hai')).includes('sirf is register ke ghodon'))
t = await askIt('Rajasthan ke stallion'); check('the assistant finds horses by type and place', t.includes('stallion') && t.includes('Rajasthan'))
check('says which word it did not understand', (await askIt('kala khubsurat stallion')).includes('“khubsurat” main nahi samajh paya'))
check('narrows the relatives of a horse', (await askIt('Raja ke bachche Kerala mein')).includes('Raja ke bachchon mein se koi ghoda nahi mila'))
check('tells the details of one horse', (await askIt('Raja ka rang')).includes('Raja ka rang'))
check('does not answer the opposite', (await askIt('stallions without dna')).includes('cannot leave something out'))
check('a question cannot carry code', (await askIt('<img src=x onerror=alert(1)> ka baap')).length > 0 && !(await guest.p.locator('.answer img[src=x]').count()))
// A horse that has died.
await virat.go(`/horse/${raja}/edit`); await virat.p.locator('label', { has: virat.p.locator('[name=late]') }).click(); await virat.send('Save'); await guest.go('/horse/' + raja); check('a late horse is called so', await guest.p.innerText('h1') === 'Late Raja' && !(await guest.main()).includes('Available for stud service'))
await guest.go('/horse/' + prabhas); await guest.tab('bloodline'); check('also in the bloodline', (await guest.p.innerText('.tree')).includes('Late Raja')); await guest.go('/ask'); t = await askIt('Prabhas ka baap'); check('and in the assistant', t.includes('Late Raja hai')); check('which knows it', (await askIt('kya Raja zinda hai')).includes('nahi raha'))
await virat.go(`/horse/${raja}/edit`); await virat.p.locator('label', { has: virat.p.locator('[name=late]') }).click(); await virat.send('Save'); await guest.go('/horse/' + raja); check('and a mistake can be corrected', await guest.p.innerText('h1') === 'Raja')
// Admin looks at the site as a member, and can change nothing.
const manage = async (who, what) => { await admin.go('/members?q=' + encodeURIComponent(who)); await admin.p.locator('.members a').first().click(); await admin.p.waitForURL(/\/members\/\d+$/); if (what) await admin.p.locator('#manage summary', { hasText: what }).click(); return admin.p.locator('#manage form', { has: admin.p.locator('[name=reason]') }).filter({ visible: true }) }
await (await manage('Virat Stud', 'See the site')).locator('[name=reason]').fill('Cannot see his horses'); await admin.p.getByRole('button', { name: 'See as Virat Test' }).click(); await admin.p.locator('.looking').waitFor()
check('a bar says whose view it is', (await admin.p.innerText('.looking')).includes('You see the site as Virat Test')); await admin.go(`/horse/${raja}`); check('admin sees what the member sees', await admin.p.locator('.proacts a', { hasText: 'Edit' }).count() === 1)
await admin.go('/members'); check('admin pages are closed meanwhile', (await admin.main()).includes('Not found')); await admin.go('/profile'); await admin.p.locator('main form', { has: admin.p.locator('[name=farm]') }).getByRole('button', { name: 'Save', exact: true }).click(); await admin.p.locator('main .err').waitFor(); check('nothing can be saved', (await admin.main()).includes('nothing was saved'))
await admin.p.locator('.looking button').click(); await admin.p.waitForURL('**/members'); check('admin is back in the own account', (await admin.main()).includes('Members') && !(await admin.p.locator('.looking').count()))
await admin.go('/log'); t = await admin.main(); check('the log has reason and end', t.includes('Cannot see his horses') && t.includes('Stopped looking as Virat Test')); check('and approvals', (await admin.go('/log?q=Approved'), await admin.main()).includes('Approved the ownership claim'))
await admin.go('/log?from=2020-01-01&to=2020-01-02'); check('the log can be asked for a day', (await admin.main()).includes('Nothing was recorded')); await virat.go('/settings'); check('the member sees that admin looked', (await virat.main()).includes('Cannot see his horses'))
await virat.go('/admin'); check('the admin page is closed to members', (await virat.main()).includes('Not found'))
await virat.go('/log'); check('the log is closed to members', (await virat.main()).includes('Not found'))
// The picture to share
await guest.go('/horse/' + prabhas); const og = new URL(await guest.p.locator('meta[property="og:image"]').getAttribute('content')), pictureOf = async path => { const r = await guest.c.request.get(path, { maxRedirects: 0 }), b = await r.body(); return { status: r.status(), type: r.headers()['content-type'], kept: r.headers()['cache-control'], to: r.headers().location, jpeg: b[0] === 0xff && b[1] === 0xd8 } }
let pic = await pictureOf(site + og.pathname + og.search); check('a link has a wide picture', pic.status === 200 && pic.type === 'image/jpeg' && pic.jpeg && pic.kept.includes('s-maxage'))
pic = await pictureOf(`${site}/card/${prabhas}?as=wide&l=en&v=made-up`); check('a made-up address leads to the real one', pic.status === 307 && pic.to === og.pathname + og.search); check('no picture of an unknown horse', (await pictureOf(site + '/card/999999')).status === 404)
await guest.p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async d => { window.shared = { files: d.files.length, type: d.files[0].type, text: d.text } } }); await guest.go('/horse/' + prabhas)
await guest.p.locator('.phead button[aria-label=Share]').click(); await guest.p.locator('.sharecard img').waitFor(); check('the tall picture is shown first', await guest.p.locator('.sharecard img').evaluate(e => e.decode().then(() => e.naturalWidth === 1080 && e.naturalHeight === 1920)))
await guest.p.getByRole('button', { name: 'Share picture' }).click(); const shared = await guest.p.evaluate(() => window.shared); check('the picture goes to other apps with the link', shared?.files === 1 && shared.type === 'image/jpeg' && shared.text.includes('/horse/' + prabhas + '?s=')); const sharedPath = new URL(shared.text.match(/http\S+/)[0]).pathname + new URL(shared.text.match(/http\S+/)[0]).search
let asked = 0; await guest.p.route('**/card/**', r => ++asked === 1 ? r.abort() : r.continue()); await guest.go('/horse/' + raja); await guest.p.locator('.phead button[aria-label=Share]').click(); await guest.p.locator('.sharecard img').waitFor(); check('a lost answer is asked for once more', asked === 2)
await guest.p.unroute('**/card/**'); await guest.p.route('**/card/**', r => r.abort()); await guest.go('/horse/' + raja); await guest.p.locator('.phead button[aria-label=Share]').click(); await guest.p.locator('.sharecard [role=alert]').waitFor(); await guest.p.unroute('**/card/**'); await guest.p.getByRole('button', { name: 'Try again' }).click(); await guest.p.locator('.sharecard img').waitFor(); check('and can be tried again', true)
check('or is saved', await guest.p.locator('.sharing a[download]').count() === 1); await guest.p.locator('.sharing').getByRole('button', { name: 'Close' }).click(); check('the window closes', !(await guest.p.locator('.sharing[open]').count()))
check('nothing offers a print or a PDF', (await guest.go('/horse/' + prabhas), !/certificate|\bprint\b|pdf/i.test(await guest.main()))); await guest.p.emulateMedia({ media: 'print' }); check('a print has no record on it', !(await guest.p.locator('main').isVisible()) && !(await guest.p.locator('header').first().isVisible())); await guest.p.emulateMedia({ media: null }); check('the certificate is gone', (await guest.c.request.get(`${site}/horse/${prabhas}/certificate`)).status() === 404)
// The covering register
// Days of India, as on the site. In UTC these checks failed between midnight and half past five.
const ago = n => new Date(Date.now() + 198e5 - n * 864e5).toISOString().slice(0, 10), kingId = await virat.add({ name: 'Cover King', born: '2012-01-01' }), kajal = await rohit.add({ name: 'Kajal', sex: 'female', born: '2014-01-01' })
const cover2 = async (stallion, mare, day) => { await virat.go(`/horse/${stallion}/coverings`); await virat.pick('Mare covered', { id: mare }); await virat.p.fill('[name=covered]', day); await virat.send('Save'); return virat.main() }
check('a stallion cannot be used from before it was bought', (await cover2(raja, kajal, ago(360))).includes('Raja was not yours on that date')); check('a covering is written down', (await cover2(kingId, kajal, ago(360))).includes('The mare owner is asked')); check('and waits for the mare owner', (await virat.main()).includes('Mare owner not verified'))
check('not twice', (await cover2(kingId, kajal, ago(360))).includes('already in the register')); await rohit.add({ name: 'Early Foal', born: ago(12), sire: { id: kingId }, dam: { id: kajal } }); check('an unconfirmed covering verifies nothing', (await rohit.main()).includes('Stallion owner not verified')); const earlyFoal = rohit.p.url().match(/horse\/(\d+)/)[1]
await rohit.answer('Was Kajal covered by Cover King?', 'Yes, it is right'); await rohit.go('/horse/' + earlyFoal); check('the yes of the mare owner verifies the sire', (await rohit.main()).includes('Stallion owner verified'))
await virat.go(`/horse/${kingId}/coverings`); t = await virat.main(); check('the register shows both and the foal', t.includes('Both owners confirmed') && t.includes('Early Foal') && !(await virat.p.locator('.covers button').count())); await rohit.go(`/horse/${kajal}/coverings`); check('the mare has the same register', (await rohit.main()).includes('Cover King') && !(await rohit.p.locator('main form').count()))
await guest.go(`/horse/${kingId}/coverings`); check('nobody else sees it', !(await guest.main()).includes('Kajal')); await rohit.go(`/horse/${kingId}/coverings`); check('not even another member', (await rohit.main()).includes('Not found'))
const tara = await rohit.add({ name: 'Tara Rani', sex: 'female', born: '2014-02-02' }); await cover2(kingId, tara, ago(358)); await rohit.answer('Was Tara Rani covered', 'Yes, it is right'); await rohit.add({ name: 'Later Foal', born: ago(8), sire: { id: kingId }, dam: { id: tara } }); check('a foal of a confirmed covering is verified at once', (await rohit.main()).includes('Stallion owner verified'))
await cover2(kingId, tara, ago(30)); await rohit.answer('Was Tara Rani covered', 'Reject'); await virat.go(`/horse/${kingId}/coverings`); check('a rejected covering says so', (await virat.main()).includes('Mare owner rejected this')); await virat.p.locator('.covers button', { hasText: 'Remove' }).first().click(); await virat.p.locator('dialog[open]').getByRole('button', { name: 'Yes, remove' }).click(); await virat.p.waitForFunction(() => !document.querySelector('main').innerText.includes('rejected this')); check('and can be removed', true)
await rohit.go(`/horse/${tara}/foal`); await rohit.pick('In foal to', { id: kingId }); await rohit.p.fill('[name=covered]', ago(20)); await rohit.send('Send to stallion owner'); await virat.answer('Is Tara Rani in foal to Cover King?', 'Approve'); await virat.go(`/horse/${kingId}/coverings`); check('in foal, once approved, is in the register too', (await virat.main()).split('Tara Rani').length === 3)
// Notifications. A small server stands in for the push service, and opens the messages with the keys of the phone.
const phones = new Map(), pushes = []; let gone = ''
const service = createServer((q, r) => { const parts = []; q.on('data', d => parts.push(d)).on('end', () => {
  if (q.url === gone) return r.writeHead(410).end()
  const k = phones.get(q.url); pushes.push({ to: q.url, signed: /^vapid t=[\w.-]+, ?k=[\w-]+$/.test(q.headers.authorization ?? ''), ...JSON.parse(ece.decrypt(Buffer.concat(parts), { version: 'aes128gcm', privateKey: k.ecdh, authSecret: k.auth.toString('base64url') })) }); r.writeHead(201).end() }) }).listen(3998)
const phone = async (u, path, permission = 'granted') => {
  const ecdh = createECDH('prime256v1'), auth = randomBytes(16); ecdh.generateKeys(); phones.set(path, { ecdh, auth })
  await u.c.addInitScript(({ endpoint, p256dh, auth, permission }) => {
    const sub = { toJSON: () => ({ endpoint, keys: { p256dh, auth } }), unsubscribe: async () => { localStorage.removeItem('sub'); return true } }
    window.asked = 0
    Object.defineProperty(Notification, 'permission', { get: () => localStorage.getItem('asked') ?? 'default' })
    Notification.requestPermission = async () => { window.asked++; localStorage.setItem('asked', permission); return permission }
    PushManager.prototype.getSubscription = async () => localStorage.getItem('sub') ? sub : null
    PushManager.prototype.subscribe = async () => { localStorage.setItem('sub', '1'); return sub }
  }, { endpoint: 'http://localhost:3998' + path, p256dh: ecdh.getPublicKey('base64url'), auth: auth.toString('base64url'), permission })
}
const heard = async (path, words, ms = 6000) => { for (let i = 0; i < ms / 100; i++) { const x = pushes.find(m => m.to === path && (m.title + ' ' + m.body).includes(words)); if (x) return x; await new Promise(r => setTimeout(r, 100)) } return null }
await phone(rohit, '/rohit'); await phone(virat, '/virat')
await rohit.go('/settings'); const turnOn = rohit.p.getByRole('button', { name: 'Turn on notifications' }); await turnOn.waitFor(); await rohit.p.waitForFunction(() => !document.querySelector('.notify button').disabled)
check('permission is asked only after a press', await rohit.p.evaluate(() => window.asked) === 0)
await turnOn.click(); await rohit.p.getByText('Notifications are on for this phone.').waitFor()
const hello = await heard('/rohit', ''); check('the first notification comes at once, signed and readable only by the phone', !!hello?.signed && hello.title.length > 5)
await rohit.go('/settings'); await rohit.p.getByText('Notifications are on for this phone.').waitFor(); check('notifications stay on', true)
const pushFoal = await virat.add({ name: 'Push Foal', born: ago(60), sire: { id: raja } }), told = await heard('/rohit', 'Is Raja the sire of Push Foal?')
check('the stallion owner hears about a new foal', told?.url === '/approvals')
await virat.go(`/horse/${pushFoal}/edit`); await virat.send('Save'); await new Promise(r => setTimeout(r, 700)); check('the same question is not sent again', pushes.filter(m => m.to === '/rohit' && m.body.includes('Push Foal')).length === 1)
await rohit.p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); check('the service worker runs', await rohit.p.evaluate(() => !!navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(r => !!r.active)))
// A foal due in 25 days, and choosing not to hear about approvals.
const duty = await rohit.add({ name: 'Due Rani', sex: 'female', born: '2016-01-01' }); await rohit.go(`/horse/${duty}/foal`); await rohit.pick('In foal to', { id: raja }); await rohit.p.fill('[name=covered]', ago(320)); await rohit.p.locator('main form button').last().click(); await rohit.p.waitForURL(x => !x.pathname.endsWith('/foal'))
await rohit.go('/settings'); await rohit.p.getByLabel('Approvals and transfers').click(); await rohit.p.waitForFunction(() => !document.querySelector('.notify').matches('[aria-busy=true]') && !document.querySelector('.notify input').checked)
const farmOf = async id => { await guest.go('/horse/' + id); await guest.tab('owner'); return guest.p.locator('.ownline:not(.addedby) a').first().getAttribute('href') }, rohitFarm = await farmOf(duty), viratFarm = await farmOf(pushFoal), press = async (u, farm, was, now) => { await u.go(farm); await u.p.getByRole('button', { name: was, exact: true }).click(); await u.p.getByRole('button', { name: now, exact: true }).waitFor(); await u.p.waitForLoadState('networkidle') }
await press(guest, rohitFarm, 'Follow', 'Following'); await press(rohit, viratFarm, 'Follow', 'Following')
check('the daily run answers nothing', (await guest.c.request.get(site + '/api/daily')).status() === 204); const dueNote = await heard('/rohit', 'Foal expected soon: Due Rani'); check('a foal due within 30 days is announced', dueNote?.url === '/horse/' + duty)
const dayNote = await heard('/rohit', 'News from Virat Stud'), fanNote = await heard('/rohit', 'follows your farm'); check('news of followed farms comes once a day, in one message', dayNote?.url === '/' && /And \d+ more/.test(dayNote.body) && pushes.filter(m => m.title.startsWith('News from')).length === 1); check('and so does a new follower', fanNote?.url === '/notifications')
await press(guest, rohitFarm, 'Following', 'Follow'); await press(rohit, viratFarm, 'Following', 'Follow')
await guest.c.request.get(site + '/api/daily'); await virat.add({ name: 'Quiet Foal', born: ago(50), sire: { id: raja } }); await new Promise(r => setTimeout(r, 900))
check('a second daily run sends nothing more', pushes.filter(m => m.title.includes('Due Rani')).length === 1); check('a kind that is off is not sent', !pushes.some(m => m.body.includes('Quiet Foal')))
// In the member's language, and gone after logging out
await rohit.go('/settings'); await rohit.p.getByLabel('Approvals and transfers').click(); await rohit.p.waitForFunction(() => document.querySelector('.notify input').checked)
await rohit.p.locator('.langs [value=hi]').evaluate(e => e.click()); await rohit.p.waitForFunction(() => document.documentElement.lang === 'hi')
await virat.add({ name: 'Hindi Foal', born: ago(40), sire: { id: raja } }); check('notifications are in the language of the member', !!await heard('/rohit', 'आपका इंतज़ार'))
await rohit.p.locator('.langs [value=en]').evaluate(e => e.click()); await rohit.p.waitForFunction(() => document.documentElement.lang === 'en')
await virat.go('/settings'); await virat.p.waitForFunction(() => document.querySelector('.notify button')?.disabled === false); await virat.p.getByRole('button', { name: 'Turn on notifications' }).click(); await virat.p.getByText('Notifications are on for this phone.').waitFor(); await virat.p.getByRole('button', { name: 'Turn off on this phone' }).click(); await virat.p.getByRole('button', { name: 'Turn on notifications' }).waitFor(); check('notifications can be turned off', true)
gone = '/rohit'; await virat.add({ name: 'Gone Foal', born: ago(30), sire: { id: raja } }); await new Promise(r => setTimeout(r, 900)); await rohit.go('/settings'); await rohit.p.waitForFunction(() => document.querySelector('.notify button')?.disabled === false); check('a phone that is gone is forgotten', await rohit.p.getByRole('button', { name: 'Turn on notifications' }).isVisible())
const refused = await person(); await phone(refused, '/refused', 'denied'); await refused.login('9000000012', 'new-password-9'); await refused.go('/settings'); await refused.p.waitForFunction(() => document.querySelector('.notify button')?.disabled === false); await refused.p.getByRole('button', { name: 'Turn on notifications' }).click(); await refused.p.getByText('Notifications are blocked for this site.').waitFor(); check('a refusal is explained', true)
service.close()

// Members, for admin
const listed = async q => { await admin.go('/members?' + q); return admin.p.locator('.members b').allInnerTexts() }
check('a member is found by a part of the number', (await listed('q=%2B91+90000+00012')).join() === 'Virat Test' && (await listed('q=00012')).join() === 'Virat Test'); check('by farm and place in any order', (await listed('q=pali+virat+stud')).join() === 'Virat Test'); check('nobody is found for nonsense', !(await listed('q=zzqq')).length && (await admin.main()).includes('No member was found'))
check('a sign that means "anything" to the database is only a sign', !(await listed('q=%25')).length); check('by district and status', (await listed('district=Pali&status=active')).includes('Rohit Test') && !(await listed('status=blocked')).length)
await manage('Virat Stud'); const viratPage = new URL(admin.p.url()).pathname; await admin.p.fill('[name=note]', 'Papers seen on\nthe phone'); await admin.p.getByRole('button', { name: 'Save note' }).click(); await admin.p.locator('.noted').waitFor(); t = await admin.main()
check('a private note is kept', t.includes('Papers seen on') && await admin.p.inputValue('[name=note]') === ''); check('the page tells about the member', /Last login\s+\d+ \w+ \d{4}/.test(t) && /\d+\s+Horses owned/.test(t))
let leaked = false; for (const u of [virat, guest]) for (const path of ['/farm/' + viratPage.split('/')[2], '/settings', viratPage]) { await u.go(path); leaked ||= (await u.p.content()).includes('Papers seen') } check('nobody else reads it', !leaked && (await guest.go(viratPage), await guest.main()).includes('Not found'))
await admin.go(viratPage); await admin.p.getByRole('button', { name: 'Remove', exact: true }).click(); await admin.p.getByRole('button', { name: 'Yes, remove' }).click(); await admin.p.locator('.noted').waitFor({ state: 'detached' }); check('and it can be removed', true)
const troll = await person(); /* More accounts than one address may open in a day, so this one waits. */ await crowd('198.51.100.1'); await troll.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.1' }); await troll.register('Troll Test', '', '9000000088'); await admin.go('/approvals'); await admin.p.locator('.ask', { hasText: 'Troll Test' }).getByRole('link', { name: 'Block' }).click(); await admin.p.waitForURL('**/members/*'); let why = await manage('9000000088', 'Block')
await why.locator('[name=reason]').evaluate(e => e.removeAttribute('minlength')); await why.locator('[name=reason]').fill('no'); await why.locator('button').click(); await admin.p.locator('main .err').waitFor(); check('a block needs a reason', (await admin.main()).includes('Write why'))
await why.locator('[name=reason]').fill('False horses added.'); await why.locator('button').click(); await admin.p.getByRole('button', { name: 'Unblock' }).waitFor(); await troll.go('/settings'); check('a blocked member is logged out', troll.p.url().endsWith('/login'))
await troll.login('9000000088', 'wrong-password'); check('a stranger does not learn about the block', !(await troll.main()).includes('False horses')); await troll.login('9000000088'); check('the member reads the reason', (await troll.main()).includes('This account is blocked. Reason: False horses added. Please contact admin.'))
await admin.p.getByRole('button', { name: 'Unblock' }).click(); await admin.p.getByText('False horses').waitFor({ state: 'detached' }); await troll.login('9000000088'); check('and can come back', troll.p.url() === site + '/')
if (process.env.GOOGLE_TEST_URL) {
  why = await manage('9000000014', 'Block'); await why.locator('[name=reason]').fill('Asked for it'); await why.locator('button').click(); await admin.p.getByRole('button', { name: 'Unblock' }).waitFor()
  const g = await person(); await g.c.addCookies([{ name: 'as', value: encodeURIComponent(JSON.stringify({ sub: 'g-1', email: 'changed@example.com', name: 'Asha G' })), url: process.env.GOOGLE_TEST_URL }]); await g.go('/login'); await g.p.getByRole('link', { name: /Google/ }).click(); await g.p.waitForURL('**/login?google=blocked'); check('the reason comes after a Google login too', (await g.main()).includes('Reason: Asked for it.'))
  await admin.p.getByRole('button', { name: 'Unblock' }).click(); await admin.p.getByText('Asked for it').waitFor({ state: 'detached' })
}

// The assistant about farms, members and the rest
const askAs = async (u, q, more = '') => { await u.go('/ask?q=' + encodeURIComponent(q) + more); return u.p.locator('.answer').innerText() }
await rohit.go('/profile'); if (await rohit.p.isChecked('[name=show]')) { await rohit.p.uncheck('[name=show]'); await rohit.send('Save') }
t = await askAs(guest, 'Rohit Stud ka number'); check('a hidden number stays hidden', t.includes('number nahi dikhaya') && !(await guest.p.content()).includes('9000000011')); t = await askAs(virat, 'Rohit ka phone number'); check('from members too', !(await virat.p.content()).includes('9000000011'))
for (const q of ['Rohit ka email', 'Rohit ka last login', 'Rohit ki reports', 'Rohit ke notes', 'blocked members', 'naye members', 'storage kitna hai', 'duplicate ghode', 'open reports', 'aaj kya hua']) { const x = [await askAs(guest, q), await askAs(virat, q)]; check('only admin learns: ' + q, x.every(y => /sirf admin|Only admin/.test(y))) }
check('nobody learns a password', (await askAs(admin, 'Rohit ka password')).includes('sirf is register')); check('admin gets the number', (await askAs(admin, 'Rohit ka number')).includes('9000000011')); check('and finds who a number belongs to', (await askAs(admin, '9000000011 kiska number hai')).includes('Rohit Stud') && !(await askAs(guest, '9000000011 kiska number hai')).includes('Rohit'))
await admin.p.goto(admin.p.url().split('?')[0] + '?q=' + encodeURIComponent('Rohit Stud ke baare mein')); await admin.p.getByRole('link', { name: 'Uska last login?' }).click(); await admin.p.waitForURL(/last\+login/); check('the next question knows who is meant', (await admin.p.locator('.answer').innerText()).includes('Rohit Stud ne aakhri baar'))
t = await askAs(guest, 'Rohit Stud ke ghode'); check('the horses of a farm', t.includes('Rohit Stud ke ghodon mein se')); t = await askAs(guest, 'Rohitt Stud kahan hai'); check('a farm is found by ear', t.includes('Pali')); check('farms of a district', (await askAs(guest, 'stud farms in Pali')).includes('Virat Stud'))
check('and then are mine', (await askAs(virat, 'mere ghode')).includes('Aapke ghodon')); check('what waits, by kind', /Kuch baki nahi|kaam baki/.test(await askAs(admin, 'kya pending hai')))
t = await askAs(guest, 'Raja ke baare mein batao'); check('everything about a horse, in sentences', t.includes('Owner') && /bachch[ae]/.test(t) && t.includes('DNA') && !(await guest.p.locator('.told').count())); check('names in it open their page', await guest.p.locator(`.say a[href="/horse/${raja}"]`).count() === 1 && await guest.p.locator('.say a[href^="/farm/"]').count() > 0); check('without the microchip', !/microchip/i.test(t) && (await askAs(guest, 'Raja ka microchip')).includes('owner aur admin')); t = await askAs(guest, 'compare Raja and Rani'); check('two horses side by side', await guest.p.locator('.told thead th').count() === 2)
t = await askAs(guest, 'Raja ke purane malik'); check('earlier owners', t.includes('Rohit Stud') && t.includes('Virat Stud')); check('how something is done', (await askAs(guest, 'ghoda kaise add karu')).includes('“Add”'))

// The admin page
await admin.go('/admin'); t = await admin.main(); const adminRows = await admin.p.locator('.admin .rows .howmany').allInnerTexts(), bell = parseInt(await admin.p.locator('.badge').first().innerText())
check('the admin page counts what the bell counts', adminRows.length > 0 && adminRows.reduce((n, x) => n + +x, 0) === bell && t.includes(`${bell} waiting for you`)); check('it shows eight weeks', await admin.p.locator('.weeks tbody tr').count() === 8 && +(await admin.p.locator('.weeks tbody tr').first().locator('td').nth(1).innerText()) > 5)
check('and how the site is', /\d+% used/.test(t) && t.includes('Not noted yet') && t.includes('Google login'))
const kinds = await admin.p.locator('.admin a[href^="/approvals#"]').evaluateAll(e => e.map(a => a.hash)); await admin.go('/approvals'); check('each number leads to its questions', (await Promise.all(kinds.map(k => admin.p.locator(k + '.ask').count()))).every(n => n === 1))
await admin.go('/admin'); await admin.p.locator('.weeks tbody a').first().click(); await admin.p.waitForURL('**/log?**'); check('a week leads to the log', (await admin.p.locator('.log li').count()) > 5); await admin.go('/settings'); check('and Settings leads to it', await admin.p.locator('main a[href="/admin"]').count() === 1)

// Two entries of one horse
const sher = await rohit.add({ name: 'Sher Dil', born: '2014-02-02', photo: jpg, height: '63', measured: '2024-01-01' }), sher2 = await virat.add({ name: 'Sher Dilawar', year: '2014', owner: 'Rohit Known', sire: { id: old } })
await virat.add({ name: 'Sher Cub', born: ago(300), sire: { id: sher2 } })
await rohit.go('/horse/' + sher2); await rohit.p.getByRole('button', { name: 'Save Sher Dilawar' }).click(); await rohit.p.locator('.told-saved').waitFor(); await rohit.p.waitForLoadState('networkidle')
await virat.go('/duplicates'); check('only admin joins horses', !(await virat.p.content()).includes('Entries that may be the same horse'))
await admin.go('/duplicates'); check('likely duplicates are found', (await admin.main()).includes('Sher Dil'))
await admin.go(`/duplicates?a=${sher}&b=${raja}`); check('different birth years are pointed out', (await admin.main()).includes('born in different years'))
await admin.go(`/duplicates?a=${sher}&b=${mohini}`); check('a stallion and a mare cannot be joined', (await admin.main()).includes('cannot be joined'))
const sidesOf = async id => { await admin.go(`/horse/${id}/edit`); return admin.p.locator('#photos select').evaluateAll(l => l.map(x => x.value).sort().join()) }
await rohit.go(`/horse/${sher}/edit`); await rohit.p.locator('#photos select').selectOption('left'); await rohit.p.waitForFunction(() => document.querySelectorAll('#photos .slot').length === 3)
await virat.go(`/horse/${sher2}/edit`); for (const n of [3, 2]) { await virat.p.locator('#photos .slot input[type=file]').first().setInputFiles(jpg); await virat.p.waitForFunction(n => document.querySelectorAll('#photos .slot').length === n, n) }
await admin.go(`/duplicates?a=${sher}&b=${sher2}`); await admin.p.locator(`.twins [name=keep][value=a]`).evaluate(e => e.click()); await admin.p.locator('.twins [name=pick_owner][value=a]').evaluate(e => e.click()); await admin.p.locator('.twins [name=pick_name][value=b]').evaluate(e => e.click()); await admin.p.locator('.twins [name=sure]').check(); await admin.send('Join into one horse')
t = await admin.main(); check('the joined horse has the choices and the facts of both', admin.p.url().endsWith('/horse/' + sher) && t.includes('Sher Dilawar') && t.includes('Rohit Stud') && t.includes('63 inches') && t.includes('Old King') && t.includes('Sher Cub'))
check('after a join each side has one photo, and none is lost', await sidesOf(sher) === ',left,right')
await guest.go('/horse/' + sher2); check('the old address leads to the horse', guest.p.url().endsWith('/horse/' + sher)); check('the old ID is found in the search', (await (await guest.c.request.get(`${site}/api/search?q=MBR-${sher2.padStart(4, '0')}`)).text()).includes('Sher Dilawar'))
await rohit.go('/saved'); check('who saved the one that went has the other', await rohit.p.locator(`.tile[href="/horse/${sher}"]`).count() === 1 && await rohit.p.locator('.tile').count() === 1)
await rohit.go('/approvals'); check('an open question goes to the owner who was chosen', (await rohit.main()).includes('Is Sher Dilawar the sire of Sher Cub?'))
await admin.go('/duplicates'); await admin.p.getByRole('button', { name: 'Undo', exact: true }).first().click(); await admin.p.getByRole('button', { name: 'Yes, undo' }).first().click(); await admin.p.getByRole('button', { name: 'Undo', exact: true }).waitFor({ state: 'detached' })
await guest.go('/horse/' + sher2); t = await guest.main(); check('a join can be undone: the other horse is back with its foal', guest.p.url().endsWith('/horse/' + sher2) && t.includes('Sher Cub') && t.includes('Rohit Known') && !t.includes('63 inches'))
await guest.go('/horse/' + sher); t = await guest.main(); check('and the first is as it was', t.includes('63 inches') && !t.includes('Old King') && !t.includes('Sher Cub') && !t.includes('Sher Dilawar'))
check('undoing it gives the sides back', await sidesOf(sher) === 'left' && await sidesOf(sher2) === 'left,right')
await admin.go(`/duplicates?a=${sher}&b=${sher2}`); await admin.p.getByRole('button', { name: 'These are two different horses' }).click(); await admin.p.waitForURL(x => x.pathname === '/duplicates' && !x.search); check('a pair that is two horses is not shown again', !(await admin.main()).includes('Sher Dil'))
const held = await virat.add({ name: 'Sher Dil', year: '2014' }); await admin.go('/approvals'); await admin.p.locator(`a[href='/duplicates?a=${sher}&b=${held}']`).click(); await admin.p.getByRole('heading', { name: 'Are these the same horse?' }).waitFor(); check('a held entry leads to the comparison', true)

// Helpers with some of the rights of admin
const helperRole = async (who, role) => { await admin.go('/members?q=' + who); await admin.p.locator('.members a').first().click(); await admin.p.waitForURL(/\/members\/\d+$/); await admin.p.locator('#manage summary', { hasText: 'help' }).click(); await admin.p.locator('label', { has: admin.p.locator(`[name=helps][value="${role}"]`) }).click(); await admin.p.locator('#manage form', { has: admin.p.locator('[name=helps]') }).getByRole('button', { name: 'Save' }).click(); await admin.p.locator('.facts', { hasText: { helper: 'Helper', dna: 'DNA checker', '': 'Approved' }[role] }).waitFor() }
const headings = async u => { await u.go('/approvals'); return (await u.p.locator('.ask h2').allInnerTexts()).join(' | ') }
const claimShow = async (u, id, show) => { await u.go('/horse/' + id); await u.tab('shows'); await u.p.getByText('Add a show record').click(); if (await u.p.locator('[name=fair]').count()) await u.p.locator('[name=fair]').selectOption('other'); await u.p.fill('[name=show]:visible', show); await u.p.fill('[name=year]', '2021'); await u.p.selectOption('[name=class]', 'Stallion'); await u.p.selectOption('[name=result]', 'First'); await u.p.getByRole('button', { name: 'Add show record', exact: true }).click(); await u.p.locator('.wins li', { hasText: show }).waitFor() }
const [sahay, jaanch, naya] = await Promise.all([person(), person(), person()])
await sahay.register('Sahay Test', '', '9000000091'); await jaanch.register('Jaanch Test', '', '9000000092'); await admin.answer('Sahay Test', 'Approve'); await admin.answer('Jaanch Test', 'Approve')
const sahayHorse = await sahay.add({ name: 'Sahay Ka Moti', born: '2016-02-02' }); await claimShow(sahay, sahayHorse, 'Own Show'); await claimShow(virat, raja, 'Fair Show'); await virat.go(`/horse/${raja}/edit`)
await virat.p.locator('form', { hasText: 'Attach a photo or PDF' }).locator('input[type=file]').setInputFiles(pdf); await virat.p.getByRole('button', { name: 'Send report' }).click(); await virat.p.getByRole('link', { name: 'Open report' }).first().waitFor(); const rajaReport = site + await virat.p.getByRole('link', { name: 'Open report' }).first().getAttribute('href'); await naya.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.1' }); await naya.register('Naya Test', '', '9000000093')
check('a member has no questions of admin', await headings(sahay) === ''); await helperRole('9000000091', 'helper'); await helperRole('9000000092', 'dna')
t = await headings(sahay); check('a helper gets members and shows, but no DNA report', t.includes('New member: Naya Test') && t.includes('Raja win this') && !t.includes('DNA report')); check('and nothing about their own horse', !t.includes('Sahay Ka Moti')); check('and cannot block or open a member', await sahay.p.locator('main a[href^="/members"]').count() === 0)
check('the admin pages stay closed to a helper', (await Promise.all(['/admin', '/members', '/log', '/duplicates'].map(x => sahay.c.request.get(site + x)))).every(x => x.status() === 404))
check('a member can open a DNA report', (await sahay.c.request.get(rajaReport)).ok()); check('a DNA checker can', (await jaanch.c.request.get(rajaReport)).ok()); check('and gets nothing else', /^Does this DNA report prove the parents of [^|]*( \| Does this DNA report[^|]*)*$/.test(await headings(jaanch)))
// Forged forms: another kind of question, another status.
const forge = async (u, ask, change) => { await u.go('/approvals'); const b = u.p.locator('.ask', { hasText: ask }).first(); await b.locator('form').evaluate((f, c) => { for (const [k, v] of Object.entries(c)) for (const e of f.querySelectorAll(`[name=${k}]`)) e.value = v }, change); await b.locator('form button').first().click(); await b.locator('.err').waitFor(); return b.locator('.err').innerText() }
for (const what of ['dna', 'claim']) check(`a helper cannot answer: ${what}`, (await forge(sahay, 'Raja win this', { what, id: raja })).includes('Only admin')); for (const what of ['show', 'hold', 'report', 'claim']) check(`a DNA checker cannot answer: ${what}`, (await forge(jaanch, 'Raja', { what, id: raja })).includes('Only admin'))
check('a helper cannot block', (await forge(sahay, 'Naya Test', { status: 'blocked' })).includes('Only admin'))
await sahay.answer('Naya Test', 'Approve'); await sahay.answer('Raja win this', 'Verify'); await jaanch.answer('parents of Raja', 'DNA verified'); await guest.go('/horse/' + raja); check('DNA is not under the name', !(await guest.p.innerText('.bio')).includes('DNA')); check('their answers count', (await guest.part('details')).includes('DNA verified') && /Fair Show/.test(await guest.part('shows')) && !(await guest.part('shows')).includes('Not verified')); check('the report stays open once it is checked', (await guest.c.request.get(rajaReport)).ok()); check('it opens from the page', site + await guest.p.locator('.facts a', { hasText: 'Open report' }).getAttribute('href') === rajaReport)
await admin.go('/log'); t = await admin.main(); check('the log names the helper', t.includes('Approved member Naya Test') && t.includes('Made Sahay Test a Helper'))
await claimShow(virat, raja, 'Second Show'); await sahay.go('/approvals'); await helperRole('9000000091', ''); await sahay.p.locator('.ask', { hasText: 'Raja win this' }).getByRole('button', { name: 'Verify' }).click(); await sahay.p.locator('.ask .err').waitFor(); check('a right that is taken away stops at once', (await sahay.p.locator('.ask .err').innerText()).includes('Only admin')); check('and the questions are gone', await headings(sahay) === ''); await admin.answer('Raja win this', 'Verify')

// The page of a farm: follow, tabs, grid
const farmPage = '/farm/' + viratPage.split('/')[2], followers = u => u.p.locator('.protop li').nth(1).locator('b').innerText(), horsesOf = async u => +(await u.p.locator('.protop li b').first().innerText())
await guest.go(farmPage); check('the number of followers shows from nought', await followers(guest) === '0'); check('all horses are in the grid', await guest.p.locator('.tile').count() === Math.min(24, await horsesOf(guest)))
const wa = new URL((await reach(guest)).wa); check('Message opens WhatsApp with a first message', wa.host === 'wa.me' && wa.pathname === '/919829012345' && wa.searchParams.get('text').includes('I saw Virat Stud on Marwari Studbook.') && wa.searchParams.get('text').includes(farmPage))
const named = await guest.p.locator('.shelves a').evaluateAll(l => l.map(a => [a.firstChild.textContent, +a.querySelector('small').textContent.replace(/,/g, ''), a.getAttribute('href')])); let right = named.length > 2 && named.filter(x => !['All', 'Bred here', 'Owned earlier'].includes(x[0])).reduce((n, x) => n + x[1], 0) === named[0][1]
for (const [tab, n, to] of named) { await guest.go(to); right &&= n > 0 && await guest.p.locator('.tile').count() === Math.min(24, n) && (await guest.p.locator('.shelves [aria-current]').innerText()).startsWith(tab) } check('each tab shows as many horses as it says', right)
await guest.go(farmPage + '?show=mare'); const oneMare = await guest.p.locator('.tile').first().getAttribute('href'); await guest.p.locator('.tile').first().click(); await guest.p.waitForURL('**' + oneMare); check('a photo in the mares tab opens the page of a mare', (await guest.main()).includes('Mare'))
await guest.go(farmPage); await guest.p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await guest.p.locator('.shelves a', { hasText: 'Mares' }).click(); await guest.p.waitForURL('**show=mare'); await guest.p.locator('.shelves [aria-current]', { hasText: 'Mares' }).waitFor(); check('the tabs stay in view and a new tab begins at its first horse', await guest.p.evaluate(() => { const bar = document.querySelector('.shelves').getBoundingClientRect(), first = document.querySelector('.tile').getBoundingClientRect(); return bar.top >= 0 && bar.bottom < innerHeight && first.top >= bar.bottom - 2 && first.top < innerHeight }))

await rohit.go(farmPage); await rohit.p.getByRole('button', { name: 'Follow', exact: true }).click(); await rohit.p.getByRole('button', { name: 'Following' }).waitFor(); check('following counts at once', await followers(rohit) === '1'); await rohit.p.waitForLoadState('networkidle'); await guest.go(farmPage); check('and for everybody', await followers(guest) === '1')
await rohit.go(farmPage); await rohit.p.getByRole('button', { name: 'Following' }).click(); await rohit.p.getByRole('button', { name: 'Follow', exact: true }).waitFor(); await rohit.p.waitForLoadState('networkidle'); await rohit.go(farmPage); check('and can be stopped', await followers(rohit) === '0' && await rohit.p.getByRole('button', { name: 'Follow', exact: true }).count() === 1)
await virat.go(farmPage); check('the owner edits and shares instead', await virat.p.getByRole('link', { name: 'Edit profile' }).count() === 1 && await virat.p.getByRole('button', { name: 'Share profile' }).count() === 1 && await virat.p.getByText('Follow', { exact: true }).count() === 0)

// Four photos from fixed sides
{
const id = await virat.add({ name: 'Chaar Taraf', born: '2016-06-06', photo: jpg }), shots = virat.p.locator('#photos figure'), slots = virat.p.locator('#photos .slot'), side = n => shots.nth(n).locator('select')
await virat.go(`/horse/${id}/edit`); check('a slot with an outline for each side', await slots.count() === 4 && await slots.locator('svg.outline').count() === 4)
await slots.first().locator('input[type=file]').setInputFiles(jpg); await shots.nth(1).waitFor(); check('a chosen photo is sent at once and fills its slot', await slots.count() === 3 && await virat.p.locator('#photos select').evaluateAll(l => l.map(x => x.value).join()) === ',left')
await side(0).selectOption('front'); await virat.p.waitForFunction(() => document.querySelectorAll('#photos .slot').length === 2); check('an earlier photo can be given a side', !(await virat.p.innerText('#photos')).includes('undefined'))
await side(0).selectOption('left'); await virat.p.waitForFunction(() => [...document.querySelectorAll('#photos select')].map(x => x.value).sort().join() === ',left'); check('a side has one photo', await slots.count() === 3)
await side(1).selectOption('back'); await virat.p.waitForFunction(() => document.querySelectorAll('#photos .slot').length === 2)
await guest.go('/horse/' + id); check('the profile names the side', await guest.p.locator('#photos .tile').innerText() === 'Back')
await virat.p.reload(); for (let n = 3; n <= 5; n++) { await virat.p.locator('#photos .addany input[type=file]').setInputFiles(jpg); await virat.p.locator('#photos').getByRole('button', { name: 'Add photo' }).click(); await shots.nth(n - 1).waitFor() }
check('the four count among the five', await virat.p.locator('#photos input[type=file]').count() === 0 && (await virat.p.innerText('#photos h2')).includes('5 / 5'))
await virat.p.setViewportSize({ width: 360, height: 800 }); check('the photo forms fit a small phone', await virat.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}

// An account is closed at the request of the member
{
const jaane = await person(); await jaane.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.9' }); await jaane.register('Jaane Wala', 'Jaane Stud', '9000000097'); 
const maa = await jaane.add({ name: 'Jaane Maa', sex: 'female', born: '2014-02-02' }), foal = await rohit.add({ name: 'Jaane Beta', born: '2022-02-02', dam: { id: maa } }), page = await (async () => { await jaane.go('/settings'); return jaane.p.locator('main a.me').getAttribute('href') })()
await admin.go(page.replace('farm', 'members')); await admin.p.getByText('Close this account').click(); const close = admin.p.locator('#close')
check('admin reads what is deleted and what stays', (await close.innerText()).includes('This cannot be undone.') && (await close.innerText()).includes('The 1 horse they own') && (await close.innerText()).includes('open approval'))
await close.locator('[name=asked]').check(); await close.locator('[name=sure]').check(); await close.getByRole('button').click(); await admin.p.waitForURL('**/members')
await admin.go('/members?q=Jaane'); check('the member is gone from the list', !(await admin.main()).includes('Jaane Stud')); await jaane.go('/settings'); check('and is logged out at once', jaane.p.url().includes('/login'))
await jaane.login('9000000097'); check('and has no account to log in to', jaane.p.url().endsWith('/register/details')); await jaane.c.clearCookies()
await guest.go('/horse/' + maa); check('the horse stays with the name of its owner', (await guest.part('owner')).includes('Jaane') && !(await guest.p.content()).includes('9000000097'))
await admin.answer('Jaane Beta', 'Approve'); await guest.go('/horse/' + foal); check('an open question went to admin, and the bloodline stays', (await guest.part('bloodline')).includes('Jaane Maa'))
await guest.go(page); check('a closed account has no page', (await guest.main()).includes('Not found'))
}

// Block and report a member, and delete the own account
{
const bura = await person(), acha = await person(); await bura.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.31' }); await acha.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.32' })
await bura.register('Bura Admi', 'Bura Stud', '9000000071'); await acha.register('Acha Admi', 'Acha Stud', '9000000072')
const pageOf = async u => { await u.go('/settings'); return u.p.locator('main a.me').getAttribute('href') }, buraPage = await pageOf(bura), achaPage = await pageOf(acha)
await bura.go(achaPage); await bura.p.getByRole('button', { name: 'Follow', exact: true }).click(); await bura.p.getByRole('button', { name: 'Following' }).waitFor()
await acha.go(buraPage); await acha.p.getByText('Report this member').click(); await acha.p.selectOption('[name=reason]', 'Rude or threatening'); await acha.p.fill('[name=note]', 'Gaali di'); await acha.p.getByRole('button', { name: 'Send to admin' }).click(); await acha.p.getByText('Admin will look into it').waitFor()
await acha.p.getByText('Block this member').click(); await acha.p.getByRole('button', { name: 'Block Bura Stud' }).click(); await acha.p.getByText('You blocked this member.').waitFor(); check('a blocked member has no Follow button', await acha.p.getByRole('button', { name: 'Follow', exact: true }).count() === 0)
await bura.go(achaPage); check('the follow has ended and nothing tells of the block', await bura.p.getByRole('button', { name: 'Follow', exact: true }).count() === 1 && !(await bura.main()).includes('blocked'))
await bura.p.getByRole('button', { name: 'Follow', exact: true }).click(); await bura.p.getByText('This member was not found.').waitFor(); check('and cannot follow again', true)
await acha.go('/blocked'); check('Settings lists the blocked member', (await acha.main()).includes('Bura Stud')); await acha.p.getByRole('button', { name: 'Unblock' }).click(); await acha.p.getByText('You have not blocked anybody.').waitFor()
await admin.go('/approvals'); const told = admin.p.locator('li.ask', { hasText: 'Report about the member Bura Stud' }); check('admin reads the report', (await told.innerText()).includes('Gaali di')); await told.getByRole('button', { name: 'Dealt with' }).click(); await told.waitFor({ state: 'detached' })
await admin.go(buraPage.replace('farm', 'members')); check('and finds it on the page of the member', (await admin.main()).includes('Reports about this member'))
await out.go('/delete-account'); check('the page to delete an account opens without a login', (await out.main()).includes('Marwari Studbook') && await out.p.locator('main').getByRole('link', { name: 'Log in' }).count() === 1)
await admin.go('/delete-account'); check('admin cannot delete the own account there', (await admin.main()).includes('The account of admin cannot be deleted here.'))
await bura.go('/settings'); await bura.p.getByRole('link', { name: 'Delete my account' }).click(); await bura.p.waitForURL('**/delete-account'); await bura.p.locator('[name=sure]').check(); await bura.p.getByRole('button', { name: 'Delete my account' }).click(); await bura.p.getByRole('heading', { name: 'Your account was deleted' }).waitFor()
await bura.go('/settings'); check('a deleted account is logged out', bura.p.url().includes('/login')); await guest.go(buraPage); check('and has no page any more', (await guest.main()).includes('Not found'))
}

// A page loads the letters of its own language only
{
const fonts = async (language, path) => { const c = await browser.newContext(), p = await c.newPage(), sizes = []; await c.addCookies([{ name: 'language', value: language, url: site }]); p.on('response', r => { if (/woff2/.test(r.url())) sizes.push(r.body().then(b => b.length)) }); await p.goto(site + path, { waitUntil: 'networkidle' }); const lang = await p.evaluate(() => document.documentElement.lang), all = await Promise.all(sizes); await c.close(); return { lang, kb: all.reduce((a, b) => a + b, 0) / 1024 } }
const en = await fonts('en', '/'), ta = await fonts('ta', '/')
check(`letters stay light in English (${Math.round(en.kb)} KB) and Tamil (${Math.round(ta.kb)} KB)`, en.lang === 'en' && ta.lang === 'ta' && en.kb < 120 && ta.kb > en.kb && ta.kb < 200)
}

// The owner sees how many members looked, and nobody else does
{
const id = await virat.add({ name: 'Dekha Gaya', born: '2017-07-07' }), says = /One member looked at this horse in 7 days/
await virat.go('/horse/' + id); check('nothing is said when nobody looked', !says.test(await virat.main()))
await guest.go('/horse/' + id); check('who looks does not read the number', !says.test(await guest.main())); await guest.go('/horse/' + id)
await virat.go('/horse/' + id); check('the owner reads that one member looked, counted once', says.test(await virat.main()))
await virat.go('/notifications'); check('the notifications of the owner tell of it', /members? looked at your horses in 7 days/.test(await virat.main()) && (await virat.main()).includes('Most looked at:'))
}

// A tap answers at once, and only a tap opens a horse
{
await guest.go('/horses?q=a'); const cards = guest.p.locator('main .lines a'), asked = [], ask = r => { if (new URL(r.url()).pathname.startsWith('/horse/')) asked.push(r.url()) }; guest.p.on('request', ask)
for (let i = 0; i < 3; i++) { await cards.nth(i).dispatchEvent('touchstart'); await cards.nth(i).hover() }
await guest.p.waitForTimeout(500); check('a card that is only touched does not open its horse', asked.length === 0); guest.p.off('request', ask)
const slow = async r => { await new Promise(f => setTimeout(f, 1200)); await r.continue() }, name = (await cards.first().locator('b').first().innerText()).trim(); await guest.p.route('**/horse/*', slow)
const at = async s => { const b = await guest.p.locator(s).boundingBox(); return b && [b.x, b.y, b.width].map(Math.round).join() }
await cards.first().click(); await guest.p.locator('.coming').waitFor({ timeout: 700 }); check('the name stands there before the page has come', (await guest.p.locator('.coming').innerText()).includes(name) && !guest.p.url().includes('/horse/')); const before = await at('.coming .protop>:first-child')
await guest.p.waitForURL('**/horse/*'); await guest.p.locator('main .proacts').first().waitFor(); check('and makes room for it', await guest.p.locator('.coming').count() === 0 && (await guest.p.locator('main h1').innerText()).trim() === name); check(`the picture does not move (${before})`, await at('main .protop>:first-child') === before); await guest.p.unroute('**/horse/*', slow)
}

// Speaking writes the words into the box and sends nothing. The browser's own ear is replaced by one that says what the test wants.
{
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: await virat.c.storageState() }), p = await c.newPage()
await p.addInitScript(() => { window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { window.ear = this } abort() { this.onend() } }; window.say = words => { window.ear.onresult({ results: [[{ transcript: words }]] }); window.ear.onend() } })
await p.goto(site + '/horses'); const search = p.locator('main .searchbar'); await search.locator('.mic').click(); await p.getByText('Listening. Speak now.').waitFor(); check('names are heard in English letters', await p.evaluate(() => ear.lang) === 'en-IN')
await p.evaluate(() => say('raja')); await p.locator('main .hits a').first().waitFor(); check('a search can be spoken', await p.locator('main [name=q]').inputValue() === 'raja' && new URL(p.url()).pathname + new URL(p.url()).search === '/horses')
await search.locator('.mic').click(); await p.evaluate(() => { ear.onerror({ error: 'not-allowed' }); ear.onend() }); check('a closed microphone is explained', await p.getByText('Allow the microphone in your browser, or type.').waitFor({ timeout: 4000 }).then(() => true, () => false))
await p.goto(`${site}/horse/${raja}/edit`); const about = p.locator('[name=about]'), box = p.locator('.speakable', { has: about }), old = (await about.inputValue()).trimEnd(); await box.locator('.mic').click(); await p.evaluate(() => say('calm with children')); check('a description can be spoken, behind what is there', await about.inputValue() === (old ? old + ' ' : '') + 'calm with children'); check('and the room left is counted', (await box.locator('.countdown').innerText()).startsWith(String((old ? old.length + 1 : 0) + 18)))
await p.addInitScript(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; window.webkitSpeechRecognition = window.SpeechRecognition = undefined }); await p.goto(site + '/horses'); await p.locator('main .searchbar').waitFor(); await p.waitForTimeout(300); check('no microphone where the browser cannot listen', await p.locator('.mic').count() === 0); await c.close()
}

// The same photo on two horses
{
const drawing = (l, t, r, b) => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="#cde"/><rect y="600" width="1200" height="300" fill="#563"/><ellipse cx="560" cy="430" rx="300" ry="130" fill="#731"/><rect x="330" y="480" width="50" height="280" fill="#420"/><rect x="740" y="480" width="50" height="280" fill="#420"/><circle cx="250" cy="250" r="90" fill="#731"/><rect x="960" y="300" width="160" height="330" fill="#eee"/></svg>')).extract({ left: l, top: t, width: 1200 - l - r, height: 900 - t - b })
const whole = tmpdir() + '/whole.jpg', cut = tmpdir() + '/cut.jpg'; await drawing(0, 0, 0, 0).jpeg().toFile(whole); await drawing(60, 40, 90, 20).resize(500).jpeg({ quality: 50 }).toFile(cut)
await virat.add({ name: 'Photo Asli', born: '2011-01-01', photo: whole }); const two = await rohit.add({ name: 'Photo Nakli', born: '2012-01-01', photo: cut }), pair = admin.p.locator('#photos li')
await admin.go('/duplicates'); check('a cut and smaller copy on another horse is found, and nothing else', await pair.count() === 1 && (await pair.innerText()).includes('Photo Asli') && (await pair.innerText()).includes('Photo Nakli'))
await admin.go('/admin'); check('the admin page tells it', (await admin.main()).includes('One photo is on two different horses')); await guest.go('/horse/' + two); check('members are not told', !(await guest.main()).includes('two different'))
await admin.go('/duplicates'); await pair.getByRole('button', { name: 'This is fine' }).click(); await pair.waitFor({ state: 'detached' }); await admin.go('/duplicates'); check('and it can be put away', await pair.count() === 0)
}

// News from the farms a member follows
{
await rohit.go('/following'); let n = await rohit.main(); check('without a farm to follow, some are suggested', n.includes('Follow stud farms to see') && await rohit.p.locator('.tofollow li').count() > 0)
await rohit.go(farmPage); await rohit.p.getByRole('button', { name: 'Follow', exact: true }).click(); await rohit.p.getByRole('button', { name: 'Following' }).waitFor(); await rohit.p.waitForLoadState('networkidle')
const khabar = await virat.add({ name: 'Khabar Foal', born: ago(20) }); await virat.add({ name: 'Khabar Horse', born: '2015-01-01' }); await rohit.go('/following'); n = await rohit.main()
check('a new foal and a new horse are news', n.includes('Khabar Foal is born') && n.includes('New horse: Khabar Horse') && n.indexOf('Khabar Horse') < n.indexOf('Khabar Foal')); check('a verified show result is news', n.includes('Show result of')); check('not of other farms', !/New horse: Kajal|Kajal is born/.test(n))
await rohit.p.locator('.post', { hasText: 'Khabar Foal is born' }).locator('a.ph').click(); await rohit.p.waitForURL('**/horse/' + khabar); check('and opens the horse', true);
await out.go('/following'); check('news is for members', new URL(out.p.url()).pathname === '/login')
}

// The foals of a stallion in numbers
{
const ganak = await virat.add({ name: 'Ganak', born: '2008-01-01' }), report = () => guest.p.locator('.foalreport'), look = async () => { await guest.go('/horse/' + ganak); await guest.tab('results') }
const one = await virat.add({ name: 'Ganak Ek', born: '2020-01-01', colour: 'black', sire: { id: ganak } }); await virat.add({ name: 'Ganak Do', born: '2020-06-01', colour: 'black', sire: { id: ganak } }); await look(); check('two foals need no numbers', await report().count() === 0)
await virat.add({ name: 'Ganak Teen', born: '2021-06-01', colour: 'bay', sire: { id: ganak } }); await look(); const rows = await report().locator('.bars li').allInnerTexts(); check('foals are counted by year and colour', rows.map(x => x.replace(/\s+/g, ' ').trim()).join('|') === '2021 1|2020 2|Black 2|Kumed (bay) 1')
await claimShow(virat, one, 'Ganak Fair'); await look(); check('a show result that nobody checked does not count', !(await report().innerText()).includes('Ganak Fair')); await admin.answer('Ganak Fair', 'Verify'); await look(); check('a verified one does', (await report().innerText()).includes('1 foal with a verified show result') && (await report().innerText()).includes('First, Stallion'))
}

// Asking for a covering
{
const king = await virat.add({ name: 'Arzi King', born: '2015-01-01', stud: true }), rani = await rohit.add({ name: 'Arzi Rani', sex: 'female', born: '2016-01-01' }), dusri = await rohit.add({ name: 'Arzi Dusri', sex: 'female', born: '2016-02-01' }); await rohit.add({ name: 'Arzi Bachchi', sex: 'female', born: ago(300) })
const wish = async (mare, note) => { await rohit.go(`/horse/${king}/request`); await rohit.p.selectOption('[name=mare]', String(mare)); await rohit.p.fill('[name=wanted]', ago(-30)); await rohit.p.fill('[name=note]', note); await rohit.send('Send request'); return rohit.main() }

await virat.go('/horse/' + king); check('an owner is not offered their own stallion', !(await virat.main()).includes('Request a covering'))
await rohit.go(`/horse/${king}/request`); check('a filly that is too young cannot be chosen', !(await rohit.p.locator('[name=mare]').innerText()).includes('Arzi Bachchi') && (await rohit.p.locator('[name=mare]').innerText()).includes('Arzi Rani'))
let r = await wish(rani, 'Can she come in January?'); check('the request is sent and its state shows', r.includes('Request sent') && r.includes('Waiting for the stallion owner') && r.includes('Can she come in January?'))
check('the same mare cannot be asked for twice', (await wish(rani, 'Again')).includes('already asked for this mare'))
await virat.go('/approvals'); let card = virat.p.locator('.ask', { hasText: 'Can she come in January?' }); check('the stallion owner is asked, without a number', await card.count() === 1 && !(await card.locator('a[href^="tel:"]').count()))
await admin.go('/approvals'); check('admin is not asked', !(await admin.main()).includes('Arzi Rani'))
await card.locator('[name=reply]').fill('Bring her on Monday'); await card.locator('[name=phone]').check(); await card.getByRole('button', { name: 'Accept', exact: true }).click(); await card.waitFor({ state: 'detached' })
await rohit.go('/requests'); r = await rohit.main(); check('the mare owner sees the yes, the words and the number', r.includes('Accepted') && r.includes('Bring her on Monday') && await rohit.p.locator('.ask a[href^="tel:"]').count() === 1)
await virat.go(`/horse/${king}/coverings`); check('the register waits for the date', (await virat.main()).includes('Agreed, not covered yet')); const due = virat.p.locator('.covers li', { hasText: 'Arzi Rani' }); await due.locator('[name=covered]').fill(ago(0)); await due.getByRole('button', { name: 'Save' }).click(); await virat.p.waitForFunction(() => !document.querySelector('main').innerText.includes('Agreed, not covered yet')); check('and becomes a covering', (await virat.main()).includes('Mare owner not verified'))
await rohit.answer('Was Arzi Rani covered', 'Yes, it is right'); await rohit.go('/requests'); check('which the request shows', (await rohit.main()).includes('Covered '))
await wish(dusri, 'Second one'); await virat.go('/approvals'); card = virat.p.locator('.ask', { hasText: 'Second one' }); await card.getByRole('button', { name: 'Decline', exact: true }).click(); await card.waitFor({ state: 'detached' }); await rohit.go('/requests'); check('a no shows too', (await rohit.main()).includes('Declined')); check('and cannot be asked again at once', (await wish(dusri, 'Please')).includes('30 days'))
const teesri = await rohit.add({ name: 'Arzi Teesri', sex: 'female', born: '2016-03-01' }); await wish(teesri, 'Third one'); await rohit.p.locator('.ask', { hasText: 'Third one' }).getByRole('button', { name: 'Take back' }).click(); await rohit.p.locator('dialog[open]').getByRole('button', { name: 'Yes, take back' }).click(); await rohit.p.waitForFunction(() => !document.querySelector('main').innerText.includes('Third one')); await virat.go('/approvals'); check('a request can be taken back', !(await virat.main()).includes('Third one'))
await wish(teesri, 'Fourth one'); await virat.go(`/horse/${king}/edit`); check('requests are only for stallions at stud', (await guest.go(`/horse/${kingId}/request`), !(await guest.main()).includes('Send request')))
}

// The calendar of fairs
let fairPage = ''
{
const jeeta = await virat.add({ name: 'Mela Jeeta', born: '2016-01-01' }); await claimShow(virat, jeeta, 'Mela Purana'); await admin.answer('Mela Purana', 'Verify')
const mela = async (name, from, to) => { await admin.go('/fairs'); await admin.p.getByText('Add a fair').click(); await admin.p.fill('[name=name]', name); await admin.p.fill('[name=place]', 'Pushkar'); await admin.p.selectOption('[name=state]', 'Rajasthan'); await admin.p.fill('[name=from]', from); await admin.p.fill('[name=to]', to); await admin.send('Add to the calendar'); return new URL(admin.p.url()).pathname }
await guest.go('/fairs'); check('a visitor sees the calendar and cannot add to it', (await guest.main()).includes('No fair is in the calendar yet') && !(await guest.p.locator('main form').count()))
const old = await mela('Mela Purana', '2021-03-01', '2021-03-04'), now = await mela('Mela Aaj', ago(2), ago(0)); await mela('Mela Kal', ago(-20), ago(-22)); check('the same fair is not added twice', (await mela('mela aaj', ago(1), ago(0)), (await admin.main()).includes('already in the calendar')))
await guest.go(old); check('a record typed before is on the page of the fair', (await guest.main()).includes('Mela Jeeta'))
await guest.go('/fairs'); let f = await guest.main(); check('what is coming stands first', f.indexOf('Mela Aaj') < f.indexOf('Mela Kal') && f.indexOf('Mela Kal') < f.indexOf('Already held') && f.indexOf('Already held') < f.indexOf('Mela Purana'))
await virat.go('/horse/' + jeeta); await virat.tab('shows'); await virat.p.getByText('Add a show record').click(); const list = await virat.p.locator('[name=fair]').innerText(); check('an owner chooses a fair that has begun', list.includes('Mela Aaj') && !list.includes('Mela Kal') && !(await virat.p.locator('[name=show]:visible').count()))
await virat.p.locator('[name=fair]').selectOption({ label: 'Mela Aaj, ' + ago(2).slice(0, 4) }); await virat.p.selectOption('[name=class]', 'Stallion'); await virat.p.selectOption('[name=result]', 'Champion'); await virat.p.getByRole('button', { name: 'Add show record', exact: true }).click(); await virat.p.locator('.wins li', { hasText: 'Mela Aaj' }).waitFor()
await guest.go(now); check('a result waits for admin', (await guest.main()).includes('No verified result yet')); await admin.answer('Mela Aaj', 'Verify'); await guest.go(now); f = await guest.main(); check('and then stands on the page of the fair', f.includes('Mela Jeeta') && f.includes('Champion'))
await admin.go(now); await admin.p.getByText('Correct this fair').click(); await admin.p.fill('[name=name]', 'Mela Naya'); await admin.send('Save'); await guest.go('/horse/' + jeeta); await guest.tab('shows'); check('a correction reaches the horse', (await guest.main()).includes('Mela Naya') && await guest.p.locator(`.wins a[href="${now}"]`).count() === 1)
await virat.go('/horse/' + jeeta); await virat.tab('shows'); await virat.p.getByText('Add a show record').click(); await virat.p.locator('[name=fair]').selectOption('other'); check('another show can still be typed', await virat.p.locator('[name=show]:visible').count() === 1)
await admin.go(old); await admin.p.getByRole('button', { name: 'Remove' }).click(); await admin.p.locator('dialog[open]').getByRole('button', { name: 'Yes, remove' }).click(); await admin.p.waitForURL('**/fairs'); await guest.go('/horse/' + jeeta); await guest.tab('shows'); check('a removed fair leaves the record', (await guest.main()).includes('Mela Purana')); fairPage = now
}

// A sentence in the search
{
await virat.add({ name: 'Vakya Wala', born: '2016-05-05', colour: 'black', height: '64', measured: '2024-01-01' }); const type = async q => { await guest.go('/horses'); await guest.p.locator('main [name=q]').fill(q); await guest.p.keyboard.press('Enter'); await guest.p.waitForURL(x => x.search.length > 1 && !x.searchParams.get('q')); return new URL(guest.p.url()).searchParams }
let at = await type('black stallions from 60 to 66 inches'); check('a sentence becomes filters', at.get('colour') === 'black' && at.get('type') === 'stallion' && at.get('inches') === '60..66' && (await guest.main()).includes('Vakya Wala'))
check('each can be seen and taken away', await guest.p.locator('.found .chip').count() === 2); await guest.p.locator('.found .chip', { hasText: '60 to 66 inches' }).click(); await guest.p.waitForURL(x => !x.searchParams.get('inches')); check('and the others stay', new URL(guest.p.url()).searchParams.get('colour') === 'black')
at = await type('राजस्थान में काला घोड़ा 70 इंच से ऊपर'); check('in Hindi too', at.get('state') === 'Rajasthan' && at.get('colour') === 'black' && at.get('inches') === '70..' && (await guest.main()).includes('No horse matches this'))
await guest.p.getByRole('button', { name: /^Filters/ }).click(); await guest.p.locator('.sheet [name=type][value=mare]').check({ force: true }); await guest.p.locator('.sheet footer button').last().click(); await guest.p.waitForURL('**type=mare**'); check('the sheet of filters keeps the limits', new URL(guest.p.url()).searchParams.get('inches') === '70..')
await guest.go('/?q=raja'); check('a name stays a name', new URL(guest.p.url()).searchParams.get('q') === 'raja'); await guest.go('/?q=' + encodeURIComponent('tallest stallion here')); check('what the filters cannot say goes to the assistant', await guest.p.locator('main a[href^="/ask?q="]').count() === 1)
for (const bad of ['fee=..99999999&months=99999999..&inches=0.5..&born=0..99999999', "fee=1'..2", 'months=5..1']) check('odd limits are no error ' + bad, (await guest.c.request.get(site + '/?' + bad)).status() === 200)
}

// Terms and the complaints contact
{
await guest.go('/terms'); t = await guest.main(); check('the terms say that the dummy address does not work yet', t.includes('complaints@example.com') && t.includes('does not work yet'))
await guest.p.getByRole('link', { name: 'हिन्दी में पढ़ें' }).click(); await guest.p.getByRole('heading', { name: 'नियम', exact: true }).waitFor(); check('they are in Hindi too', (await guest.main()).includes('शिकायत'))
const fresh = await person(); await fresh.go('/register'); check('the registration form links to the terms', await fresh.p.locator('main a[href="/terms"]').count() === 1)
await virat.go('/settings'); check('and so does Settings', await virat.p.locator('main a[href="/terms"]').count() === 1)
await admin.go('/admin'); check('admin is warned about the dummy', (await admin.main()).includes('still a dummy'))
const save = async (name, email) => { await admin.p.fill('#contact [name=name]', name); await admin.p.fill('#contact [name=email]', email); await admin.p.locator('#contact button').click() }
await save('Asha Desk', 'desk@studbook'); await admin.p.locator('#contact .err').waitFor(); check('half an address is refused', true)
await save('Asha Desk', 'desk@studbook.in'); await admin.p.locator('#contact .ok').waitFor(); await guest.go('/terms'); t = await guest.main(); check('the new contact shows at once', t.includes('Asha Desk') && t.includes('desk@studbook.in') && !t.includes('does not work yet'))
await admin.go('/admin'); check('and the warning is gone', !(await admin.main()).includes('still a dummy'))
}

// Bred here: the breeder comes from the owner of the dam
{
const born = async id => { await guest.go('/horse/' + id); return (await guest.part('owner')).replace(/\s+/g, ' ') }, atFarm = async () => { await guest.go(farmPage + '?show=bred'); return guest.p.locator('.tile[href="/horse/' + beta + '"]').count() }
const maa = await virat.add({ name: 'Janam Maa', sex: 'female', born: '2014-03-03' }), beta = await rohit.add({ name: 'Janam Beta', born: '2023-05-01', dam: { id: maa } })
check('no breeder before the dam is verified', (await born(beta)).includes('Breeder Not known') && await atFarm() === 0)
await virat.go('/approvals'); await virat.answer('Janam Beta', 'Approve'); check('then it is the owner of the dam at birth', /Breeder [^(]*Virat/.test(await born(beta)))
check('and the farm shows it, though another member owns it', await atFarm() === 1)
await rohit.go(`/horse/${beta}/edit`); await rohit.p.locator('label', { has: rohit.p.locator('[name=breeder][value=unknown]') }).click(); await rohit.send('Save'); check('the owner can clear it', (await born(beta)).includes('Breeder Not known') && await atFarm() === 0)
const own = await virat.add({ name: 'Janam Ghar', born: '2022-05-01', dam: { id: maa } }); check('at once when the dam is their own', /Breeder [^(]*Virat/.test(await born(own)))
const named = await virat.add({ name: 'Janam Dost', born: '2020-05-01', breeder: 'Thakur Moolsingh', dam: { id: maa } }); check('a breeder that was entered stays', (await born(named)).includes('Thakur Moolsingh'))
}

// Many at once, and the lists
{
const [ek, doosra] = await Promise.all([person(), person()]); for (const u of [ek, doosra]) await u.c.setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.1' }); await ek.register('Ek Saath', '', '9000000081'); await doosra.register('Do Saath', '', '9000000082')
const manyHorse = await virat.add({ name: 'Saath Wala', born: '2015-03-03' }); await claimShow(virat, manyHorse, 'Together Show')
await admin.go('/approvals'); const tick = text => admin.p.locator('.ask', { hasText: text }).locator('.pickbox input'), approveAll = () => admin.p.locator('.many').getByRole('button', { name: /^Approve \d+$/ })
check('no bar until something is ticked', await approveAll().count() === 0); check('a DNA report is not for many at once', await admin.p.locator('.ask', { hasText: 'Does this DNA report' }).locator('.pickbox').count() === 0)
await tick('Ek Saath').check(); await tick('Do Saath').check(); await tick('Together Show').check(); check('the bar counts the ticks', (await approveAll().innerText()) === 'Approve 3')
// One of the three is answered elsewhere first
const other = await admin.c.newPage(); await other.goto(site + '/approvals'); await other.locator('.ask', { hasText: 'Do Saath' }).getByRole('button', { name: 'Approve' }).click(); await other.locator('.ask', { hasText: 'Do Saath' }).waitFor({ state: 'detached' }); await other.close()
await approveAll().click(); await admin.p.getByText('2 approved, 1 not.').first().waitFor(); check('one that was answered does not stop the others', true)
t = await headings(admin); check('the approved ones are gone', !t.includes('Ek Saath') && !t.includes('Saath Wala')); await admin.go('/log'); t = await admin.main(); check('each has its own entry in the log', t.includes('Approved member Ek Saath') && t.includes('Approved member Do Saath') && t.includes('Saath Wala'))
const sheet = async list => { const r = await admin.c.request.get(`${site}/admin/download/${list}`), b = await r.body(); let at = 0, out = {}
  while (b.readUInt32LE(at) === 0x04034b50) { const size = b.readUInt32LE(at + 18), n = b.readUInt16LE(at + 26), from = at + 30 + n; out[b.toString('utf8', at + 30, from)] = inflateRawSync(b.subarray(from, from + size)).toString(); at = from + size }
  return { type: r.headers()['content-type'], name: r.headers()['content-disposition'], xml: out['xl/worksheets/sheet1.xml'] } }
const members = await sheet('members'), horses = await sheet('horses')
check('members come as an Excel file', members.type.includes('spreadsheetml') && /marwari-studbook-members-[\d-]+\.xlsx/.test(members.name) && members.xml.includes('Ek Saath') && members.xml.includes('9000000081')); check('horses too', horses.xml.includes('Saath Wala') && horses.xml.includes('/horse/' + manyHorse))
check('no password or DNA file is in them', !/scrypt|\$2[aby]\$|password|google|note|report/i.test(members.xml.replace(/<row r="(?!1").*/s, '')) && !/scrypt|[0-9a-f]{64}/i.test(members.xml + horses.xml)); check('no formulas', !/<f[ >]/.test(members.xml + horses.xml))
await admin.go('/log'); t = await admin.main(); check('a download is in the log', t.includes('Downloaded the list of members') && t.includes('Downloaded the list of horses'))
check('nobody else can download', (await Promise.all([sahay, jaanch, virat, guest].flatMap(u => ['members', 'horses'].map(x => u.c.request.get(`${site}/admin/download/${x}`))))).every(r => r.status() === 404)); check('no other list exists', (await admin.c.request.get(site + '/admin/download/constructor')).status() === 404)
}

// Public changes
await guest.go('/horse/' + raja); await guest.tab('details'); t = await guest.p.locator('#changes').innerText(); check('the changes of a horse are public', t.includes('Added to the studbook') && t.includes('DNA verified') && t.includes('new owner')); check('with who and when', /\d+ \w+ \d{4}, (Admin|Rohit Stud|Virat Stud)/.test(t))
check('the newest first', await guest.p.locator('#changes li').last().evaluate(e => e.textContent.includes('Added to the studbook'))); check('without prices, reports, photos or numbers', !/₹|report:|Reported|photo|show record|\d{10}|Sold to [A-Z]/i.test(t.replace('DNA report sent', '')))

// Verified stud farm
{
const farmId = farmPage.split('/').pop(), tick = async (u, path, where) => { await u.go(path); return u.p.locator(where).count() }
const give = async how => { await admin.go('/members/' + farmId); await admin.p.locator('#manage summary', { hasText: 'Verify this stud farm' }).click(); await admin.p.locator(`[name=how][value=${how}]`).check(); await admin.p.getByRole('button', { name: 'Give the mark' }).click(); await admin.p.getByText('Verified stud farm.').waitFor() }
check('no farm has the mark by itself', await tick(guest, farmPage, '.checked') === 0 && await tick(guest, '/farms', '.farmtick') === 0); await give('visit')
await guest.go(farmPage); await guest.p.getByText('What was checked?').click(); t = await guest.main(); check('the farm says what was checked, how and when', /Admin visited this farm on \d+ \w+ \d{4}\./.test(t) && t.includes('cannot be bought'))
check('the mark is in the list, once', await tick(guest, '/farms', '.farmtick') === 1); check('and beside the owner of its horse', await tick(guest, '/horse/' + raja, '.ownline .farmtick') === 1)
const found = async () => (await (await guest.c.request.get(`${site}/api/search?q=Virat`)).json()).farms.find(f => String(f.id) === farmId)?.checked; check('and in the search', await found() === true)
await virat.go('/profile'); check('the owner is told what takes it away', (await virat.main()).includes('Your farm is verified')); const saveMine = async () => { await virat.p.locator('form', { has: virat.p.locator('[name=farm]') }).getByRole('button', { name: 'Save', exact: true }).click(); await virat.p.locator('main form .ok').first().waitFor() }
await saveMine(); check('saving without a change keeps it', await found() === true); await virat.go('/profile'); await virat.p.fill('[name=farm]', 'Another Stud'); await saveMine(); check('another name takes it away', await found() === false)
await virat.go('/profile'); await virat.p.fill('[name=farm]', 'Virat Stud'); await saveMine(); check('the old name does not bring it back', await found() === false)
await give('call'); check('a call is named as a call', (await (async () => { await guest.go(farmPage); await guest.p.getByText('What was checked?').click(); return guest.main() })()).includes('by phone on')); await admin.go('/members/' + farmId); await admin.p.getByRole('button', { name: 'Take the mark away' }).click(); await admin.p.getByRole('button', { name: 'Yes, take it away' }).click(); await admin.p.locator('#manage summary', { hasText: 'Verify this stud farm' }).waitFor(); check('admin can take it away', await found() === false)
await admin.go('/log'); t = await admin.main(); check('both are in the log', t.includes('Verified the stud farm Virat Stud by a visit') && t.includes('Took the verified mark from Virat Stud')); await give('visit')
}

// Saved horses
{
const mark = (u, id) => u.p.locator('.savable', { has: u.p.locator(`a[href="/horse/${id}"]`) }).getByRole('button', { name: /^Save / }), saved = async (u, path = '/saved') => { await u.go(path); return (await u.p.locator('.tile').evaluateAll(l => l.map(a => a.getAttribute('href').split('/').pop()))).join() }
const press = async (u, id) => { const b = mark(u, id), was = await b.getAttribute('aria-pressed'); await b.click(); await u.p.waitForFunction(([id, was]) => document.querySelector(`.savable a[href="/horse/${id}"] ~ button`)?.getAttribute('aria-pressed') !== was, [id, was]); await u.p.waitForLoadState('networkidle') }
check('a visitor has no lists', await (async () => { await out.go('/saved'); return out.p.url().endsWith('/login') })())
const grid = async () => { await sahay.go('/horse/' + old); await sahay.tab('results') }; await grid(); await press(sahay, raja); check('a card saves a horse', await saved(sahay) === raja); await grid(); check('the mark shows in the grid too', await mark(sahay, raja).getAttribute('aria-pressed') === 'true')
await sahay.go('/horse/' + raja); await sahay.tab('details'); await sahay.p.getByRole('link', { name: 'Choose a list' }).click(); await sahay.p.waitForURL('**/saved/' + raja); await sahay.p.fill('main [name=name]', 'Stallions for Rani'); await sahay.p.getByRole('button', { name: 'Save', exact: true }).click(); await sahay.p.waitForURL('**/horse/' + raja)
await sahay.go('/horse/' + prabhas); await sahay.p.getByRole('button', { name: 'Save Prabhas' }).click(); await sahay.p.locator('.told-saved').waitFor(); await sahay.p.waitForLoadState('networkidle'); check('the last saved comes first', await saved(sahay) === `${prabhas},${raja}`)
const list = await sahay.p.locator('.shelves a', { hasText: 'Stallions for Rani' }).getAttribute('href'); check('a list holds what was put in it', await saved(sahay, list) === raja); check('nobody else can open the list', (await rohit.c.request.get(site + list)).status() === 404); check('nor see it', !(await saved(rohit)).split(',').includes(prabhas) && !(await rohit.main()).includes('for Rani'))
const steal = await rohit.c.newPage(); await steal.goto(site + '/saved/' + sher); await steal.evaluate(v => { const i = Object.assign(document.createElement('input'), { type: 'hidden', name: 'list', value: v }); document.querySelector('main form').append(i) }, list.split('=')[1]); await steal.getByRole('button', { name: 'Save', exact: true }).click(); await steal.waitForURL('**/horse/' + sher); await steal.close(); check('a forged form cannot fill the list of another member', await saved(sahay, list) === raja)
await sahay.p.getByText('Change the name').click(); await sahay.p.fill('main [name=name]', 'For Rani'); await sahay.p.getByRole('button', { name: 'Save', exact: true }).click(); await sahay.p.locator('.shelves a', { hasText: /^For Rani/ }).waitFor(); check('a list can be renamed', true)
await sahay.go('/saved/' + prabhas); await sahay.p.fill('main [name=name]', 'for rani'); await sahay.p.getByRole('button', { name: 'Save', exact: true }).click(); await sahay.p.getByText('already have a list').waitFor(); check('two lists cannot have one name', true)
await sahay.go('/saved'); await press(sahay, prabhas).catch(() => {}); check('the mark takes a horse away again', await saved(sahay) === raja)
await sahay.go(list); await sahay.p.getByRole('button', { name: 'Delete list' }).click(); await sahay.p.getByRole('button', { name: 'Yes, remove' }).click(); await sahay.p.waitForURL('**/saved'); check('without the list the horse stays saved', await saved(sahay) === raja && await sahay.p.locator('.shelves').count() === 0)
}

// Notices of admin
{
const day = n => new Date(Date.now() + 198e5 + n * 864e5).toISOString().slice(0, 10), shown = async u => { await u.go('/farms'); return u.p.locator('.notices p').allInnerTexts() }
const write = async (en, hi, state = '', from = 0, to = 2) => { await admin.go('/notices'); await admin.p.fill('[name=body_en]', en); await admin.p.fill('[name=body_hi]', hi); await admin.p.selectOption('[name=state]', state); await admin.p.fill('[name=from]', day(from)); await admin.p.fill('[name=to]', day(to)); await admin.p.getByRole('button', { name: 'Put up notice' }).click(); await admin.p.locator('.people li', { hasText: en }).or(admin.p.locator('main .err')).first().waitFor() }
check('only admin writes notices', (await Promise.all([sahay, virat, out].map(u => u.c.request.get(site + '/notices')))).every(r => r.status() === 404)); check('no notice, no bar', (await shown(out)).length === 0)
await write('Fair in Pushkar', 'पुष्कर में मेला'); await write('Only Gujarat', 'सिर्फ गुजरात', 'Gujarat'); await write('Only Rajasthan', 'सिर्फ राजस्थान', 'Rajasthan'); await write('Next week', 'अगले हफ्ते', '', 5, 6)
check('a visitor sees what is for everybody, from its first day', (await shown(out)).join() === 'Fair in Pushkar'); check('a member sees their state too', (await shown(virat)).join() === 'Only Rajasthan,Fair in Pushkar')
await virat.p.locator('.notices > div', { hasText: 'Fair in Pushkar' }).getByRole('button', { name: 'Close notice' }).click(); await virat.p.locator('.notices > div', { hasText: 'Fair in Pushkar' }).waitFor({ state: 'detached' }); await virat.p.waitForLoadState('networkidle')
check('a closed notice stays closed', (await shown(virat)).join() === 'Only Rajasthan'); const phone2 = await person(); await phone2.login('9000000012', 'new-password-9'); check('on another phone too', (await shown(phone2)).join() === 'Only Rajasthan')
await out.p.getByRole('button', { name: 'Close notice' }).click(); check('and for a visitor', (await shown(out)).length === 0); check('others still see it', (await shown(rohit)).includes('Fair in Pushkar'))
await admin.go('/notices'); t = await admin.main(); check('admin sees how many closed it', t.includes('Closed by 1 member.') && t.includes('Not started')); await write('Wrong days', 'गलत दिन', '', 2, 1); check('the days must fit', (await admin.main()).includes('cannot be before the first day'))
for (const x of ['Fair in Pushkar', 'Only Gujarat', 'Only Rajasthan', 'Next week']) { await admin.go('/notices'); const li = admin.p.locator('.people li', { hasText: x }); await li.getByRole('button', { name: 'Remove' }).first().click(); await li.getByRole('button', { name: 'Yes, remove' }).click(); await li.waitFor({ state: 'detached' }) }
check('a removed notice is gone', (await shown(rohit)).length === 0); await admin.go('/log'); t = await admin.main(); check('notices are in the log', t.includes('Wrote a notice for Rajasthan') && t.includes('Removed a notice: Fair in Pushkar'))
}

// Updates about a horse
{
  const tab = async u => { await u.go('/horse/' + raja); await u.tab('updates') }, list = u => u.p.locator('.posts')
  await rohit.go('/horse/' + raja); check('no tab for updates before there is one', await rohit.p.locator('nav.jump a').count() > 3 && await rohit.p.locator('#updates').count() === 0)
  await tab(virat); await virat.p.getByText('Write an update').click(); await virat.p.fill('[name=text]', 'Raja walked 20 km today\nand ate well'); await virat.p.getByRole('button', { name: 'Add update' }).click(); await list(virat).getByText('walked 20 km').waitFor(); check('the owner writes an update', true)
  await tab(rohit); check('a member reads it', (await list(rohit).innerText()).includes('ate well')); check('but cannot write or remove one', await rohit.p.getByText('Write an update').count() === 0 && await list(rohit).getByRole('button').count() === 0)
  await out.go('/horse/' + raja); check('a visitor does not get it', !(await out.p.content()).includes('walked 20 km'))
  const farm = await rohit.p.locator('.ownline:not(.addedby) a').getAttribute('href'); await rohit.go(farm); const follow = rohit.p.getByRole('button', { name: 'Follow', exact: true }), fresh = await follow.count() > 0; if (fresh) { await follow.click(); await rohit.p.getByRole('button', { name: 'Following' }).waitFor() }
  await rohit.go('/following'); check('it is news for those who follow the farm', /Update on [\s\S]*walked 20 km/.test(await rohit.main()))
  if (fresh) { await rohit.go(farm); await rohit.p.getByRole('button', { name: 'Following' }).click(); await follow.waitFor() }
  await tab(virat); await virat.p.locator('.post').first().getByRole('button', { name: 'Remove' }).click(); await virat.p.getByRole('button', { name: 'Yes, remove' }).last().click(); await virat.p.waitForFunction(() => !document.querySelector('.post')); check('the owner removes it', true)
}
// Horses for sale
{
  const pick = v => virat.p.locator('#sale label', { has: virat.p.locator(`[name=for_sale][value=${v}]`) }).click(), edit = () => virat.go('/horse/' + raja + '/edit'), offer = u => u.p.locator('#sale')
  await edit(); check('the price shows only for a horse for sale', !await virat.p.locator('[name=price]').isVisible()); await pick('yes'); await virat.p.fill('[name=price]', 'many'); await virat.send('Save'); check('a wrong price is refused', (await virat.main()).includes('Enter the price in rupees'))
  await virat.p.fill('[name=price]', '2,50,000'); await virat.p.fill('[name=sale_note]', 'Only to a good home'); await virat.send('Save'); await virat.p.waitForURL(u => !u.pathname.endsWith('/edit')); await rohit.go('/horse/' + raja); check('a member sees the price and the terms', /For sale[\s\S]*₹2,50,000[\s\S]*good home/.test(await offer(rohit).innerText()))
  await rohit.go('/horses?sale=1'); check('the filter finds it, with its price', await rohit.p.locator('.card').count() === 1 && (await rohit.main()).includes('₹2,50,000')); await out.go('/horse/' + raja); check('a visitor does not see the price', !(await out.p.content()).includes('2,50,000'))
  await guest.go('/ask'); t = await askIt('3 lakh tak ke bikau stallion'); check('the assistant finds what is for sale up to a price', /daam ₹3,00,000 tak/.test(t) && t.includes('Raja') && t.includes('₹2,50,000'))
  check('and says when the price is too low', !(await askIt('bikau stallion 1 lakh tak')).includes('Raja')); check('one horse is asked about', (await askIt('Is Raja for sale?')).includes('Raja is for sale. The price is ₹2,50,000.')); check('and one that is not for sale', (await askIt('Prabhas bikau hai kya')).includes('bikri ke liye nahi hai'))
  await guest.go('/horses?q=' + encodeURIComponent('3 lakh tak ke bikau stallion')); check('the search reads the price too', await guest.p.locator('.card').count() === 1 && (await guest.main()).includes('Price: Up to ₹3,00,000'))
  await rohit.go('/horse/' + raja); await rohit.tab('details'); const listed = await rohit.p.locator('#changes').innerText(); check('the price is not in the public list of changes', listed.includes('Added to the studbook') && !/₹|price|sale,/i.test(listed))
  await edit(); await virat.p.fill('[name=price]', ''); await virat.send('Save'); await virat.p.waitForURL(u => !u.pathname.endsWith('/edit')); await virat.go('/horse/' + raja); check('without a price the owner is asked', (await offer(virat).innerText()).includes('Ask the owner'))
  await edit(); await pick('no'); await virat.send('Save'); await virat.p.waitForURL(u => !u.pathname.endsWith('/edit')); await virat.go('/horse/' + raja); check('and it can be taken back', await offer(virat).count() === 0)
}
// Videos from other sites
{
  const asked = []; await virat.c.route(/instagram\.com|youtube|facebook\.com/, r => { asked.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: 'player' }) })
  const add = async link => { const f = virat.p.locator('#videos form', { has: virat.p.locator('[name=link]') }); await f.locator('[name=link]').fill(link); await f.getByRole('button', { name: 'Add video' }).click() }
  await virat.go('/horse/' + raja + '/edit'); await add('https://example.com/reel/C1a2b3'); await virat.p.getByText('Paste the link of one public video').waitFor(); check('a link to another site is refused', await virat.p.locator('#videos .cliprow').count() === 0)
  await add('https://www.instagram.com/reel/C1a2b3xyz/?igsh=secret'); await virat.p.locator('#videos .cliprow').first().waitFor(); await add('https://www.instagram.com/reel/C1a2b3xyz/'); await virat.p.getByText('already here').waitFor(); await add('https://fb.watch/abcDEF12/'); await virat.p.locator('#videos .cliprow').nth(1).waitFor()
  check('a link is kept without the part about the sharer', !(await virat.p.locator('#videos').innerText()).includes('secret') && await virat.p.locator('#videos .cliprow').count() === 2)
  await virat.go('/horse/' + raja); const play = virat.p.getByRole('button', { name: 'Play video' }); await play.waitFor(); check('nothing is loaded from the other site before the tap', asked.length === 0 && await virat.p.locator('iframe').count() === 0); check('a short link opens on its own site', await virat.p.locator('a.clip[href="https://fb.watch/abcDEF12/"][rel~="noopener"]').count() === 1)
  await play.click(); await virat.p.locator('.clipbox iframe').waitFor(); await virat.p.waitForTimeout(300); check('the tap loads it', asked.length === 1 && asked[0] === 'https://www.instagram.com/reel/C1a2b3xyz/embed/'); check('and says what to do when nothing plays', (await virat.p.locator('.clipbox').innerText()).includes('removed or is private')); check('the player fits the phone', await virat.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await out.go('/horse/' + raja); check('a visitor gets no video', !(await out.p.content()).includes('C1a2b3xyz')); await rohit.go('/horse/' + raja); check('another member sees it', await rohit.p.getByRole('button', { name: 'Play video' }).count() === 1)
  await virat.go('/profile'); await add('https://youtu.be/dQw4w9WgXcQ?si=x'); await virat.p.locator('#videos .cliprow').waitFor(); const page = await virat.p.locator('a[href^="/farm/"]').first().getAttribute('href'); await rohit.go(page); check('the farm shows its video', await rohit.p.getByRole('button', { name: 'Play video' }).count() === 1)
  await virat.go('/horse/' + raja + '/edit'); for (const n of [1, 0]) { await virat.p.locator('#videos .cliprow').first().getByRole('button', { name: 'Remove' }).click(); await virat.p.getByRole('button', { name: 'Yes, remove' }).last().click(); await virat.p.waitForFunction(n => document.querySelectorAll('#videos .cliprow').length === n, n) } check('and videos can be removed', true)
}
// Bulk copying is slowed, stopped and told to admin
{
  const robot = await person(), many = async (u, n, path) => { const out = []; for (let i = 0; i < n; i += 10) out.push(...await Promise.all(Array.from({ length: Math.min(10, n - i) }, (_, k) => u.c.request.get(site + path(i + k)).then(r => r.text())))); return out }
  await robot.c.setExtraHTTPHeaders({ 'x-forwarded-for': '203.0.113.7' }); const shut = x => x.includes('That is enough for today')
  let got = await many(robot, 80, i => '/horses?q=raja' + i); check('a visitor who asks without end is stopped', got.slice(0, 50).every(x => !shut(x)) && shut(got.at(-1)) && got.filter(x => !shut(x)).length < 75)
  await robot.go('/horses?q=somebody'); check('and is asked to log in', (await robot.main()).includes('Many horses were opened') && await robot.p.locator('.locked a[href^="/login?next="]').count() === 1); await robot.go('/horse/' + raja); check('one kind does not close the other', (await robot.main()).includes('Log in to see the bloodline'))
  const other = await person(); await other.c.setExtraHTTPHeaders({ 'x-forwarded-for': '203.0.113.8' }); await other.go('/horses?q=raja'); check('nobody else is stopped', await other.p.locator('.glimpses a').count() > 0)
  await robot.register('Nakal Test', 'Nakal Stud', '9000000017'); await admin.go('/admin'); check('admin is not told about usual readers', !(await admin.main()).includes('Opened very many horses'))
  await robot.go('/horses?q=raja'); got = await many(robot, 110, i => '/horses?page=' + (i + 300)); check('a new member is stopped sooner', got.slice(0, 60).every(x => !shut(x)) && shut(got.at(-1))); await admin.go('/admin'); check('and admin is told early', await admin.p.locator('#busy li', { hasText: 'Nakal Stud' }).count() === 1)
  await admin.p.locator('#busy li a', { hasText: 'Nakal Stud' }).click(); await admin.p.waitForURL('**/members/*'); await admin.p.locator('#manage summary', { hasText: 'Verify this stud farm' }).click(); await admin.p.locator('[name=how][value=call]').check(); await admin.p.getByRole('button', { name: 'Give the mark' }).click(); await admin.p.getByText('Verified stud farm.').waitFor(); check('a call counts as a checked number', (await admin.main()).includes('Checked by admin'))
  await robot.go('/horses?q=raja'); got = await many(robot, 230, i => '/horses?page=' + (i + 2)); check('a member is stopped too, much later', got.slice(0, 100).every(x => !shut(x)) && shut(got.at(-1))); await robot.go('/horses?q=raja'); check('what was open before stays open', await robot.p.locator('.card').count() > 0)
  await admin.go('/admin'); const told = admin.p.locator('#busy li', { hasText: 'Nakal Stud' }); check('admin is told who it was', /0 horses, 200 lists|horses, 20\d lists/.test(await told.innerText())); await told.locator('a').click(); await admin.p.waitForURL('**/members/*'); check('and can block the account from there', await admin.p.getByRole('button', { name: 'Block' }).count() + await admin.p.getByText('Block').count() > 0)
  const crawler = await person(); await crawler.c.setExtraHTTPHeaders({ 'x-forwarded-for': '203.0.113.9' }); await crawler.go('/'); check('no person sees the trap', await crawler.p.locator('a[href="/horses/export"]').count() === 1 && !await crawler.p.locator('a[href="/horses/export"]').isVisible())
  await crawler.c.request.get(site + '/horses/export'); await crawler.go('/horse/' + raja); check('a program that follows it has to log in', (await crawler.main()).includes('Many horses were opened'))
  await robot.c.request.get(site + '/horses/export'); await robot.go('/horse/' + raja); check('a member is not stopped by it', !shut(await robot.main())); await admin.go('/admin'); check('but admin is told', (await admin.p.locator('#busy').innerText()).includes('hidden link'))
  const searches = await Promise.all(Array.from({ length: 200 }, () => robot.c.request.get(site + '/api/search?q=raja').then(r => r.status()))); check('searches without a pause are refused', searches.includes(429) && searches.filter(x => x === 200).length <= 180) // the minute may change in between, so up to twice 90 are answered
}
// Adding a photo or words from the home page, and posts of farms that are not followed
{
  await virat.go('/'); check('the home has no second button to add', !(await virat.p.locator('.compose').count())); await virat.p.locator('.tabs').getByRole('link', { name: 'Add' }).click(); await virat.p.locator('.compose').click(); await virat.p.waitForURL('**/post'); check('the horse added last is chosen', await virat.p.locator('.whose input').first().isChecked()); await virat.p.locator(`.whose label:has([value="${raja}"])`).click()
  await virat.p.getByRole('button', { name: 'Share', exact: true }).click(); await virat.p.locator('main .err').waitFor(); check('nothing at all is not news', (await virat.p.locator('main .err').innerText()).includes('Add a photo, or write'))
  await virat.p.locator(`.whose label:has([value="${raja}"])`).click(); await virat.p.fill('[name=text]', 'Raja won hearts in Pushkar'); await virat.p.getByRole('button', { name: 'Share', exact: true }).click(); await virat.p.waitForURL(`**/horse/${raja}?shared**`); check('sharing says that it worked', (await virat.main()).includes('Shared with everyone who follows your farm') && (await virat.main()).includes('won hearts'))
  const shy = await person(); await shy.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.158' }); await shy.register('Naya Dost', '', '9000000158'); await shy.c.setExtraHTTPHeaders({}); await shy.go('/'); const post = shy.p.locator('.suggested .post', { hasText: 'Raja won hearts' })
  check('it is suggested to those who do not follow', await post.count() === 1); const farms = await shy.p.locator('.suggested .postby').evaluateAll(l => l.map(a => a.getAttribute('href'))); check('no farm fills the suggestions', Math.max(...farms.map(f => farms.filter(x => x === f).length)) <= 2)
  await post.getByRole('button', { name: /^Follow / }).click(); await post.getByRole('button', { name: /^Following/ }).waitFor(); await shy.p.waitForLoadState('networkidle'); check('the post stays under the finger', await post.count() === 1); await shy.go('/?news=100'); check('once followed it is news of a followed farm', await shy.p.locator('.home > .feed .post', { hasText: 'Raja won hearts' }).count() === 1 && await shy.p.locator('.suggested .post', { hasText: 'Raja won hearts' }).count() === 0)
  // The bell
  const bell = virat.p.locator('.homehead .bell'), sheet = virat.p.locator('.notepanel'); await virat.p.setViewportSize({ width: 390, height: 844 }); await virat.go('/'); await bell.locator('.badge').waitFor(); await bell.click(); await sheet.locator('.notelist').waitFor(); let s = await sheet.innerText()
  check('the panel tells who follows the farm', s.includes('Naya Dost follows your farm') && s.includes('Good news about')); await virat.p.waitForTimeout(500); const edge = await sheet.boundingBox(); check('it stands at the right', Math.abs(edge.x + edge.width - 390) < 2 && edge.x > 20 && edge.height === 844)
  await virat.p.goBack(); await sheet.waitFor({ state: 'hidden' }); check('the way back closes it and stays on the home page', new URL(virat.p.url()).pathname === '/' && await bell.locator('.badge').count() === 0)
  await bell.click(); await sheet.locator('.notelist').waitFor(); await virat.p.mouse.click(8, 400); await sheet.waitFor({ state: 'hidden' }); check('a press beside it closes it', true); await bell.click(); await sheet.getByRole('button', { name: 'Close', exact: true }).click(); await sheet.waitFor({ state: 'hidden' }); check('so does the cross', true)
  await bell.click(); await sheet.locator('a', { hasText: 'Naya Dost' }).click(); await virat.p.waitForURL('**/farm/*'); await virat.p.goBack(); await virat.p.waitForURL(site + '/'); check('a notification opens its page, and the way back leads home', true)
  await admin.p.setViewportSize({ width: 390, height: 844 }); await admin.go('/'); await admin.p.locator('.homehead .bell').click(); await admin.p.locator('.notepanel .notelist').waitFor(); s = await admin.p.locator('.notepanel').innerText(); check('approvals are in the panel and stay under Approvals', s.includes('Waiting for your answer') && await admin.p.locator('.notepanel a[href="/approvals"]').count() > 0 && await admin.p.locator('.tabs .badge').count() === 1); await admin.go('/'); await admin.p.waitForLoadState('networkidle'); check('the bell is quiet once they were seen', await admin.p.locator('.homehead .bell .badge').count() === 0)
  await out.go('/notifications'); check('notifications need a login', new URL(out.p.url()).pathname === '/login')
  await shy.go('/post'); check('without a horse there is nothing to share yet', (await shy.main()).includes('Add your first horse') && !(await shy.p.locator('main form').count())); await shy.c.close()
}
// The home of a member
{
  await rohit.go('/'); let h = await rohit.main(); const posts = () => rohit.p.locator('.post').count(), first = await rohit.p.evaluate(() => document.querySelectorAll('.post').length)
  check('home begins with the followed farms and their news, with Ask at the top', await rohit.p.locator('.homehead a[href="/ask"]').isVisible() && await rohit.p.locator('.farmrow').isVisible() && h.includes('Virat Stud') && first >= 10)
  await rohit.p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await rohit.p.waitForFunction(n => document.querySelectorAll('.post').length > n, first); check('more news comes on scrolling', await posts() > first && new URL(rohit.p.url()).searchParams.get('news') >= 20)
  const mare = await virat.add({ name: 'Ghar Ki Ghodi', sex: 'female', born: '2016-02-02' }), calf = await virat.add({ name: 'Ghar Ka Bachcha', born: ago(5), dam: { id: mare }, sire: { id: raja } }); await rohit.go('/?news=100'); const born = rohit.p.locator('.post', { hasText: 'Ghar Ka Bachcha is born' }); h = await born.innerText()
  check('a new foal is told with its parents, today', h.includes('Ghar Ka Bachcha is born') && h.includes('New foal, today') && /Sire\s+Raja/.test(h) && /Dam\s+Ghar Ki Ghodi/.test(h) && await born.locator(`a[href="/horse/${calf}"]`).count() === 1)
  await guest.go('/'); h = await guest.main(); check('without a farm to follow the page is not empty', h.includes('Suggested for you') || h.includes('Stud farms you could follow') || h.includes('Newest horses')); check('nothing to do, no such part', !h.includes('For you'))
  await guest.p.setViewportSize({ width: 390, height: 844 }); await guest.p.locator('.tabs').getByRole('link', { name: 'Search' }).click(); await guest.p.waitForURL('**/horses'); check('all horses have their own page', await guest.p.locator('.card').count() > 10)
  await guest.go('/?q=raja&page=1'); check('an old link to a search opens it', guest.p.url() === site + '/horses?q=raja')
}
// The order for each member
{
  await rohit.go('/?news=40'); const posts = await rohit.p.locator('.post').evaluateAll(l => l.map(p => ({ farm: p.querySelector('.postby').getAttribute('href'), suggested: p.innerText.includes('Suggested for you'), key: p.innerText.slice(0, 200) })))
  check('a suggested post stands between news of followed farms, never two together', posts.slice(0, 5).filter(p => p.suggested).length <= 1 && posts.slice(0, 4).every(p => !p.suggested))
  await rohit.go('/'); const short = await rohit.p.locator('.post').evaluateAll(l => l.map(p => p.innerText.slice(0, 200))); check('asking for more news does not change what was shown', short.slice(0, 10).every((x, i) => x === posts[i].key))
  const wall = async u => { await u.go('/horses'); return u.p.locator('.wall').first().locator('a').evaluateAll(l => l.map(a => a.getAttribute('href'))) }, one = await wall(rohit), again = await wall(rohit), two = await wall(guest)
  check('the photos in Search stay in place on the way back', one.join() === again.join()); check('and are not the same for every member', one.join() !== two.join())
  await rohit.go('/horses?page=2'); const second = await rohit.p.locator('.wall').first().locator('a').evaluateAll(l => l.map(a => a.getAttribute('href'))); check('the second page repeats no horse', second.length > 0 && !second.some(x => one.includes(x)))
}
// Show less like this
{
  await rohit.go('/'); const post = rohit.p.locator('.home > .feed .post').nth(2), horse = await post.locator('.ph').first().getAttribute('href'), same = () => rohit.p.locator(`.post a.ph[href="${horse}"]`).count(), dots = post.locator('.dots')
  await dots.click(); await post.locator('.postchoice').waitFor(); await rohit.p.locator('.homehead h1').click(); await post.locator('.postchoice').waitFor({ state: 'detached' }); check('the menu of a post closes on a press outside', true)
  await dots.click(); await post.getByRole('button', { name: 'Show less like this' }).click(); await post.locator('.lessdone').waitFor(); check('all posts of that horse make way for one line', await same() === 0)
  await post.getByRole('button', { name: /^Undo/ }).click(); await post.locator('.ph').first().waitFor(); check('and come back with Undo', await same() > 0); await rohit.p.waitForLoadState('networkidle')
  await dots.click(); await post.getByRole('button', { name: 'Show less like this' }).click(); await post.locator('.lessdone').waitFor(); await rohit.p.waitForLoadState('networkidle'); await rohit.go('/?news=100'); check('the horse stays away from the feed', await same() === 0)
  await rohit.go('/horses'); check('and from the photos chosen in Search', !(await rohit.p.locator('.wall a').evaluateAll(l => l.map(a => a.getAttribute('href')))).includes(horse))
  await out.go('/less'); check('the list needs a login', new URL(out.p.url()).pathname === '/login')
  await rohit.go('/less'); await rohit.p.getByRole('button', { name: /^Show again/ }).click(); await rohit.p.getByText('Nothing here.').waitFor(); await rohit.go('/?news=100'); check('from Settings it comes back', await same() > 0)
}
// Discover
{
  await rohit.go('/'); check('followed farms stand in one line, fresh news with a ring', await rohit.p.locator('.farmrow a.fresh').count() > 0); await rohit.go('/?news=200'); await rohit.p.locator('.door').click(); await rohit.p.waitForURL('**/discover')
  const at = () => rohit.p.evaluate(() => [...document.querySelectorAll('.reels > li')].findIndex(e => Math.abs(e.getBoundingClientRect().top - (document.querySelector('.top').offsetHeight ? document.querySelector('.top').getBoundingClientRect().bottom : 0)) < 4)); check('Discover fills the screen with one horse', await at() === 0 && await rohit.p.evaluate(() => document.querySelector('.reels > li').getBoundingClientRect().bottom >= innerHeight - 1 && document.querySelector('.reeltext').lastElementChild.getBoundingClientRect().bottom <= document.querySelector('.tabs').getBoundingClientRect().top + 1))
  await rohit.p.mouse.move(190, 400); await rohit.p.mouse.wheel(0, 700); await rohit.p.waitForFunction(() => scrollY > 500); await rohit.p.waitForTimeout(700); check('scrolling stops at a horse', await at() > 0)
  const had = await rohit.p.locator('.reels > li').count(); await rohit.p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await rohit.p.waitForFunction(n => document.querySelectorAll('.reels > li').length > n, had); check('more horses come before the last', true)
  await rohit.go('/horses'); { const n = () => rohit.p.locator('.wall li').count(), start = await n(), down = () => rohit.p.evaluate(() => scrollTo(0, document.body.scrollHeight)); check('the list begins with one part', start >= 24)
    for (let i = 0; i < 40 && !(await rohit.main()).includes('You have seen them all'); i++) { await down(); await rohit.p.waitForTimeout(250) }
    const all = await n(), links = await rohit.p.locator('.wall a').evaluateAll(l => l.map(a => a.getAttribute('href'))); check('more horses come while scrolling, up to the last, each once', all > start && new Set(links).size === all); check('and the list has an end', (await rohit.main()).includes('You have seen them all'))
    const real = await rohit.p.locator('.wall li').evaluateAll(l => l.map(x => !!x.querySelector('img[src^="/file/"]'))), drawn = real.indexOf(false); check('horses with a photo come first', real[0] && drawn > 0 && !real.slice(drawn).includes(true))
    await rohit.p.locator('.wall a').last().click(); await rohit.p.waitForURL('**/horse/*'); await rohit.p.locator('main .pname').waitFor(); await rohit.p.goBack(); await rohit.p.waitForURL('**/horses'); await rohit.p.locator('.wall li').nth(all - 1).waitFor(); check('the way back leads to the same place', await n() === all && await rohit.p.evaluate(() => scrollY > 500)) }
  await rohit.go('/discover?n=1200'); check('and it has an end', (await rohit.main()).includes('You have seen them all'))
  const name = await rohit.p.locator('.reeltext > b').nth(2).innerText(); await rohit.go('/'); const lately = async () => (await rohit.p.locator('section', { has: rohit.p.getByRole('heading', { name: 'Opened lately' }) }).allInnerTexts()).join(), was = await lately()
  await rohit.go('/discover'); check('scrolling past is not opening', was === await (async () => { await rohit.go('/'); return lately() })()); await rohit.go('/discover'); await rohit.p.locator('.reel').nth(2).click(); await rohit.p.waitForURL('**/horse/*'); await rohit.p.locator('main .pname').waitFor(); await rohit.go('/'); check('an opened horse stands on the home', (await lately()).includes(name))
  await out.go('/discover'); check('a visitor sees no horse there', await out.p.locator('.reels').count() === 0 && (await out.main()).includes('Log in'))
}
// Good news and first steps
{
  const u = await person(); await u.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.157' }); await u.register('Pehla Kadam', 'Kadam Stud', '9000000157'); await u.c.setExtraHTTPHeaders({})
  await u.go('/'); let x = await u.main(); check('a new member is not told to add a horse', !/first steps|first horse/i.test(x) ); check('and sees posts of farms to follow', x.includes('Suggested for you') && await u.p.locator('.suggested .post').count() > 2); await u.go('/add'); check('nor offered news of a horse they do not have', !(await u.p.locator('.compose').count()))
  const born = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), foal = await u.add({ name: 'Kadam Ka Bachcha', born }); check('the first horse is thanked for', (await u.main()).includes('Thank you! This is your first horse'))
  await u.p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async d => { window.shared = { name: d.files?.[0]?.name, text: d.text } } }); await u.go('/horse/' + foal); check('a foal is good news for its owner', (await u.p.locator('.goodnews').innerText()).includes('New foal'))
  await guest.go('/horse/' + foal); check('nobody else gets the list', await guest.p.locator('.goodnews').count() === 0)
  await u.p.locator('.goodnews').getByRole('button', { name: 'Share' }).click(); await u.p.locator('.sharing[open] .sharecard img').waitFor(); await u.p.locator('.sharing[open]').getByRole('button', { name: 'Share picture' }).click(); await u.p.waitForFunction(() => window.shared); const s = await u.p.evaluate(() => window.shared); check('its picture is shared with the news and the link', s.name.endsWith('-foal.jpg') && s.text.startsWith('New foal: Kadam Ka Bachcha') && s.text.includes('?s='))
  await u.p.waitForTimeout(500)
  const card = async (id, m) => { const r = await u.c.request.get(`${site}/card/${id}?as=story&l=en&v=x${m}`); return { url: r.url(), body: (await r.body()).toString('base64') } }, plain = await card(foal, ''), news = await card(foal, '&m=foal'); check('the picture names the news', news.url.endsWith('&m=foal') && news.body !== plain.body); check('news that is not true makes the plain picture', (await card(foal, '&m=dna')).url === plain.url && (await card(foal, '&m=win-1')).url === plain.url)
  await admin.go('/admin'); x = await admin.p.locator('#progress').innerText(); check('admin sees how members are doing', /Shared\s+[1-9]\d* of \d+/.test(x) && x.includes('Too early to say'))
  await virat.go('/horse/' + raja); check('a verified win is good news', (await virat.p.locator('.goodnews').innerText()).includes('Fair')); await virat.go('/'); await virat.go('/notifications'); check('and the notifications tell the owner, three at most', await virat.p.locator('.notelist b', { hasText: 'Good news about' }).count() === 3); await virat.go('/'); check('the best of it stands on top', await virat.p.locator('.home > .joy li').count() === 1 && (await virat.p.locator('.joy').innerText()).includes('Good news about')); await u.c.close()
}
// A link or a QR code that a member shared
{
  const u = await person(), code = new URL(site + sharedPath).searchParams.get('s'), source = async path => (await u.c.request.get(site + path)).text(), sheet = u.p.locator('.loginsheet')
  await u.go(sharedPath); let x = await u.main(); check('a shared horse shows its bloodline', x.includes('Raja') && await u.p.locator('.tree .kin').count() >= 1 && !await sheet.isVisible())
  await u.p.locator('.tree a.kin').first().click(); await sheet.waitFor(); check('a tap on the sire asks for a login, and leads back', new URL(u.p.url()).pathname === '/horse/' + prabhas && (await sheet.locator('a[href^="/login"]').getAttribute('href')).endsWith(encodeURIComponent('/horse/' + prabhas))); await sheet.getByRole('button', { name: 'Close' }).click()
  let html = await source(sharedPath); check('the page names no other horse by number', [...new Set(html.match(/\/horse\/\d+/g))].join() === '/horse/' + prabhas); check('no phone number, address or chip in it', !['90000000', '9829012345', 'Virat Ki Dhani', 'near the lake', 'wa.me', 'tel:'].some(s => html.includes(s))); check('a link keeps its code for the preview', html.includes('og:url" content="' + site + sharedPath)); check('the preview picture has no code', !/og:image" content="[^"]*[&;]s=/.test(html))
  check('nor may Google list it', /noindex/.test((await u.c.request.get(site + sharedPath)).headers()['x-robots-tag'] ?? ''))
  for (const [what, path] of [['no code', '/horse/' + prabhas], ['a wrong code', `/horse/${prabhas}?s=AAAAAAAAAAAA`], ['two codes', `/horse/${prabhas}?s=${code}&s=${code}`]]) { html = await source(path); check(`${what} opens the short page only`, !html.includes('class="tree"') && html.includes('closedtabs')) }
  html = await source(`/horse/${prabhas}?s=${code}`); const its = /href="(\/file\/[0-9a-f-]{36})"[^>]*>Open report/.exec(html)?.[1]; check('a shared link opens the DNA report', !!its && (await u.c.request.get(site + its)).ok()); check('the short page has no report', !(await source('/horse/' + prabhas)).includes('/file/' + its?.slice(6)))
  check('the code of one horse opens no other', !(await source(`/horse/${raja}?s=${code}`)).includes('class="tree"'))
  const card = async (q, id = prabhas) => { const r = await u.c.request.get(`${site}/card/${id}?as=story&l=en&v=x${q}`); return { url: r.url(), body: (await r.body()).toString('base64') } }, plain = await card(''), withCode = await card('&s=' + code), wrong = await card('&s=AAAAAAAAAAAA')
  check('only the shared picture has the code to scan', withCode.url.endsWith('&s=' + code) && !plain.url.includes('&s=') && wrong.url === plain.url && withCode.body !== plain.body && !(await card('&s=' + code, raja)).url.includes('&s='))
  await guest.go('/horse/' + raja); await guest.p.evaluate(() => { window.shared = null }); await guest.p.locator('.phead button[aria-label=Share]').click(); await guest.p.locator('.sharecard img').waitFor(); await guest.p.getByRole('button', { name: 'Share picture' }).click(); const his = new URL((await guest.p.evaluate(() => window.shared)).text.match(/http\S+/)[0]); await guest.p.locator('.sharing').getByRole('button', { name: 'Close' }).click()
  html = await source(his.pathname + his.search); const foals = html.match(/class="tile" href="\/login/g)?.length ?? 0; check('its foals and shows are seen, a few', html.includes('Prabhas') && html.includes('Fair Show') && foals >= 1)
  check('the numbers of the owner are not', !['90000000', '9829012345', 'Virat Ki Dhani'].some(s => html.includes(s)))
  await rohit.go(sharedPath); check('a member gets the full page', await rohit.p.getByRole('button', { name: 'Save', exact: false }).count() > 0 && !await rohit.p.locator('.loginsheet').count())
  await u.p.setViewportSize({ width: 360, height: 640 }); await u.go('/'); check('the login is in sight right away', await u.p.evaluate(() => { const bar = document.querySelector('.tabs').getBoundingClientRect().top, seen = e => { const r = e?.getBoundingClientRect(); return !r || r.width > 0 && r.top >= 0 && r.bottom <= bar && r.right <= innerWidth }; return !!document.querySelector('.top .login') && seen(document.querySelector('.top .login')) && seen(document.querySelector('.welcome .google')) }))
  for (const l of ['ta', 'te', 'kn', 'ml', 'hi']) { await u.p.selectOption('.language select', l); await u.p.waitForFunction(l => document.documentElement.lang === l, l); check('the top of the page has room in ' + l, await u.p.evaluate(() => { const e = document.querySelector('.logo'); return e.scrollWidth <= e.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth })) }
  await u.go('/horse/' + raja); check('the login leads back to the page', (await u.p.locator('.top .login').getAttribute('href')) === '/login?next=' + encodeURIComponent('/horse/' + raja)); await u.c.close()
}
// Without a login, and before admin has approved
{
  const source = async (u, path) => (await u.c.request.get(site + path)).text()
  await out.go('/horse/' + raja); const x = await out.main(); check('a visitor sees the name, the type and the way in', x.includes('Raja') && x.includes('Stallion') && x.includes('Log in to see the bloodline'))
  let html = await source(out, '/horse/' + raja); check('foals, owners and numbers are not in the page at all', !['Virat', 'Rohit', '9829012345', '90000000', '₹25,000', 'Prabhas', 'Fair Show'].some(x => html.includes(x)))
  html = await source(out, farmPage); check('nor the address and the numbers of a farm', html.includes('Virat Stud') && !['₹', 'Prabhas', 'Virat Ki Dhani', 'near the lake', '9829012345', '90000000', 'Homebred Heer'].some(x => html.includes(x)))
  await out.go('/'); const few = () => out.p.locator('.teaser a').evaluateAll(l => l.map(a => a.getAttribute('href')).join()), first = await few(); check('home has the search and a few horses', await out.p.locator('main form').count() === 1 && first.split(',').length === 8 && await out.p.locator('.card').count() === 0); check('then asks for a login', (await out.main()).includes('Log in to see all horses, their bloodlines')); await out.go('/?page=2'); check('another page brings no other horses', await out.p.locator('.teaser').count() === 0 || await few() === first)
  { const look = await person(), sheet = look.p.locator('.loginsheet'); await look.go('/'); check('nothing covers the page on arrival', !await sheet.isVisible()); await look.p.locator('.blurred').scrollIntoViewIfNeeded(); await sheet.waitFor(); check('after a few horses a login is asked', (await sheet.innerText()).includes('Log in to see more')); await sheet.getByRole('button', { name: 'Close' }).click(); await sheet.waitFor({ state: 'hidden' })
    await look.p.evaluate(() => scrollTo(0, 0)); await look.p.locator('.blurred').scrollIntoViewIfNeeded(); await look.p.waitForTimeout(400); check('only once on a page', !await sheet.isVisible()); check('the blur is never a real photo', (await look.p.locator('.blurred img').evaluateAll(l => l.map(i => i.getAttribute('src')))).every(x => x.startsWith('/coat/other'))); await look.go('/horse/' + raja); await look.p.getByRole('button', { name: 'Bloodline' }).click(); await sheet.waitFor(); check('a closed tab asks too, and leads back here', (await sheet.locator('a[href^="/login"]').getAttribute('href')).endsWith(encodeURIComponent('/horse/' + raja))); await look.c.close() }
  await out.go(farmPage); check('a farm shows six horses at most', await out.p.locator('.teaser a').count() > 0 && await out.p.locator('.teaser a').count() <= 6); await out.go('/')
  for (const [width, height] of [[360, 640], [390, 844]]) { await out.p.setViewportSize({ width, height }); await out.go('/'); check(`and fits a screen of ${width} by ${height}`, await out.p.evaluate(() => { const s = document.querySelector('main .searchbar').getBoundingClientRect(), bar = document.querySelector('.tabs').getBoundingClientRect(); return s.bottom <= bar.top && document.querySelector('.teaser').getBoundingClientRect().top < bar.top && document.documentElement.scrollWidth <= innerWidth })) }
  await out.p.fill('main [name=q]', 'raja'); await out.p.locator('.hits a').first().waitFor(); const l = await out.p.locator('.hits a').allInnerTexts(); check('a search shows a few, by name only', l.length > 0 && l.length <= 7 && !l.join().includes('Stud,') && !l.join().includes('Old King'))
  const api = await (await out.c.request.get(site + '/api/search?q=a')).json(), more = await (await out.c.request.get(site + '/api/search?q=ra')).json(), byOwner = await (await out.c.request.get(site + '/api/search?q=Virat+Test')).json()
  check('one letter gives nothing, two a few', api.horses.length === 0 && more.horses.length > 0 && more.horses.length <= 5 && more.horses.every(h => !h.owner && !h.parents && !h.year)); check('an owner does not lead to horses', byOwner.horses.length === 0 || byOwner.similar)
  await out.p.locator('main .searchbar button:not(.mic)').click(); await out.p.waitForURL('**/horses?q=raja'); check('Search shows them on a page', await out.p.locator('.glimpses a').count() > 0 && (await out.main()).includes('Log in to see all horses'))
  await out.go('/?type=mare&state=Rajasthan'); check('a filtered list needs a login', await out.p.locator('.card, .glimpses a').count() === 0); await out.p.locator('.locked').getByRole('link', { name: 'Log in' }).click(); await out.p.waitForURL('**/login?next=**')
  await out.code('9000000019@example.com'); check('and opens after it', out.p.url() === site + '/horses?type=mare&state=Rajasthan' && (await out.main()).includes('Homebred Heer')); await out.c.clearCookies()
  if (process.env.GOOGLE_TEST_URL) { const n = await person(); await n.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.77' }); await n.go('/horse/' + raja); await n.c.setExtraHTTPHeaders({}); await n.c.addCookies([{ name: 'as', value: encodeURIComponent(JSON.stringify({ sub: 'g-77', email: 'wapas@example.com', name: 'Wapas Test' })), url: process.env.GOOGLE_TEST_URL }]); await n.p.locator('.locked .google').scrollIntoViewIfNeeded(); await n.p.locator('.loginsheet[open]').waitFor(); await n.p.locator('.loginsheet').getByRole('button', { name: 'Close' }).click(); await n.p.locator('.locked .google').click(); await n.p.waitForURL('**/register/details'); await n.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.77' }); await n.where('Rajasthan', 'Pali', 'Pali', 'Pali'); await n.p.fill('[name=phone]', '9000000177'); await n.p.getByRole('button', { name: 'Register', exact: true }).click(); await n.p.waitForURL('**/horse/' + raja); check('a new member lands on the horse they wanted to see', (await n.main()).includes('Prabhas')); await n.c.close() }
  await out.go('/login?next=//example.com'); check('the login leads nowhere else', await out.p.locator('[name=next]').first().inputValue() === '/')
  await out.go('/farms'); check('the farms need a login', !(await out.main()).includes('Virat Stud')); await out.go('/ask?q=Raja+ka+baap'); check('and the assistant', !(await out.main()).includes('Old King') && await out.p.locator('.locked').count() === 1)
  const photo = await guest.go('/horse/' + raja).then(() => guest.p.locator('a.cover').getAttribute('href')), get = (u, path) => u.c.request.get(site + path)
  check('a visitor gets only the small photo', (await get(out, photo)).status() === 403 && (await get(out, photo + '?small')).ok() && (await get(guest, photo)).ok())
  for (const path of ['/horse/' + raja, farmPage, '/farms', photo + '?small', (await get(out, `/card/${raja}?as=wide&l=en`)).url().replace(site, '')]) check('not to be listed by Google ' + path.replace(/[0-9a-f-]{36}/, ''), /noindex/.test((await get(out, path)).headers()['x-robots-tag'] ?? ''))
  const map = await source(out, '/sitemap.xml'), robots = await source(out, '/robots.txt'); check('the sitemap names no horse or farm', !/\/(horse|farm)s?\b/.test(map) && map.includes('/terms')); check('AI collectors are refused, the pages stay readable', robots.includes('GPTBot') && !/Disallow: \/(horse|farm)\/?$/m.test(robots))
  check('a shared link has a picture and a name', /og:image" content="[^"]+\/card\//.test(html = await source(out, '/horse/' + raja)) && html.includes('og:title" content="Raja'))
  const naya = await person(); await crowd('192.0.2.18'); await naya.c.setExtraHTTPHeaders({ 'x-forwarded-for': '192.0.2.18' }); await naya.register('Naya Dekhne Wala', '', '9000000018'); await naya.go('/horse/' + raja); let y = await naya.main(); check('an account that waits sees the same as a visitor', y.includes('once admin has approved') && !y.includes('Virat Stud') && !y.includes('Prabhas')); await naya.go('/?type=mare'); check('and no list', await naya.p.locator('.card').count() === 0)
}

// Levels and badges
{ await virat.go('/notifications'); const told = virat.p.locator('.notelist a[href="/level"]'); check('a new level is told', await told.count() === 1); await told.click(); await virat.p.waitForURL('**/level')
  let t = await virat.main(); check('the level shows what is next', t.includes('How points are counted') && /Points: [1-9]/.test(t) && await virat.p.locator('.levelbar progress').count() === 1); check('a badge is earned', await virat.p.locator('.badges .done', { hasText: 'First horse' }).count() === 1)
  await virat.go('/notifications'); check('and it is told once', await virat.p.locator('.notelist a[href="/level"]').count() === 0)
  await guest.go(farmPage); check('others see the level, not the points', await guest.p.locator('.levelchip').count() === 1 && await guest.p.locator('.levelbar').count() === 0); await guest.p.locator('.level summary').click(); check('and that it is no check', (await guest.main()).includes('It is not a check of the farm or its horses.'))
  await virat.go(farmPage); check('the member sees the way to the next', await virat.p.locator('.levelbar').count() === 1); await admin.go('/level'); check('admin has no level', new URL(admin.p.url()).pathname === '/settings')
  const turn = async word => { await admin.go('/admin'); await admin.p.locator('#features').getByRole('button', { name: word }).click(); await admin.p.locator('#features').getByRole('button', { name: word === 'Turn off' ? 'Turn on' : 'Turn off' }).waitFor() }
  await admin.go('/settings'); await admin.p.getByRole('link', { name: 'Feature toggles' }).click(); await admin.p.waitForURL('**/admin#features'); check('Settings leads admin to the feature toggles', await admin.p.getByRole('heading', { name: 'Feature toggles' }).isVisible()); check('members have no such link', !(await virat.go('/settings').then(() => virat.main())).includes('Feature toggles'))
  await turn('Turn off'); await guest.go(farmPage); await virat.go(farmPage); check('admin turns levels off for everybody', await guest.p.locator('.levelchip').count() === 0 && await virat.p.locator('.levelchip, .levelbar').count() === 0)
  await virat.go('/settings'); check('and their link goes', await virat.p.locator('a[href="/level"]').count() === 0); await virat.go('/level'); check('and their page', new URL(virat.p.url()).pathname === '/settings')
  await turn('Turn on'); await guest.go(farmPage); check('and on again', await guest.p.locator('.levelchip').count() === 1)
  await out.go(farmPage); check('a visitor is not shown it', await out.p.locator('.levelchip').count() === 0); await out.go('/level'); check('and the page needs a login', out.p.url().includes('/login')) }

// Owners who have not joined
const ownerSeen = async (u, id) => { await u.go('/horse/' + id); return { top: await u.p.locator('.bio').innerText(), owner: await u.part('owner') } }
const lent = await rohit.add({ owner: 'Bhanwar Naam', name: 'Naamwala', sex: 'male', year: '2012', sire: { new: 'Naam Pita', year: '2004', owner: 'Pita Malik' } })
let seen = await ownerSeen(guest, lent); check('an owner who has not joined is only a name', seen.top.includes('Owner: Bhanwar Naam') && seen.owner.includes('Bhanwar Naam') && !/not registered/i.test(seen.top + seen.owner) && !(await guest.p.locator('main a', { hasText: 'Bhanwar Naam' }).count()) && !(await guest.p.getByRole('button', { name: 'Follow', exact: true }).count()))
check('the horse says who added it, with a link', /Added by .*Rohit/.test(seen.top) && await guest.p.locator('.addedby a[href^="/farm/"]').count() === 1)
await guest.go('/horse/' + lent); const pita = (await guest.p.locator('.marks a', { hasText: 'Naam Pita' }).getAttribute('href')).split('/').pop(); seen = await ownerSeen(guest, pita); check('so does a sire that was typed in with it', /Added by .*Rohit/.test(seen.top) && !(await guest.p.locator('main a', { hasText: 'Pita Malik' }).count()))
const pages = await Promise.all(Array.from({ length: 80 }, async (_, i) => (await admin.p.request.get(`${site}/farm/${i + 1}`)).text())); check('and nobody but members has a page', pages.some(x => x.includes('Virat')) && !pages.some(x => /<h1>(Bhanwar Naam|Pita Malik)/.test(x) || x.includes('Not registered')))
await out.go('/horse/' + lent); check('a visitor is not told who added it', !/Rohit|Added by/.test(await out.p.locator('main').innerText()))
seen = await ownerSeen(guest, await rohit.add({ name: 'Khudka Naam', sex: 'male', born: '2019-03-03' })); check('nothing is said when the owner added it', !seen.top.includes('Added by'))
const blank = await rohit.add({ owner: '', name: 'Binamalik', sex: 'female', year: '2013' }); seen = await ownerSeen(guest, blank); check('the owner may stay empty', !/Not known|Owner:/.test(seen.top) && !/Owner now|Ownership history/.test(seen.owner) && seen.owner.includes('Is this your horse?'))

// Languages
const tooWide = () => [...document.querySelectorAll('h1, h2, header a, .tabs a, .tabs button, main .btn, main button, .seg label, .account, .language, dt')].filter(e => e.checkVisibility() && !e.closest('.scroll, .filters, .shelf, .farmrow, .sr') && e.offsetWidth > 1 && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || e.getBoundingClientRect().right > innerWidth + 1 || e.matches('.language') && e.getBoundingClientRect().left < (document.querySelector('.top summary')?.getBoundingClientRect().right ?? 0))).map(e => e.textContent.trim()).join('; ')
// A parent nobody knows, with the horses behind it.
const behind = await virat.add({ name: 'Gap Foal', born: '2024-02-02' }), treeOf = async (u, id) => { await u.go(`/horse/${id}`); await u.tab('bloodline'); return u.p.locator('#bloodline .tree').innerText() }
await virat.go(`/horse/${behind}/parent/sire`); await virat.p.getByRole('link', { name: 'Name the grandsire' }).click(); await virat.p.waitForURL('**/behind/ss'); await virat.pick('Grandsire', { new: 'Gap Dada', year: '2010' }); await virat.send('Save')
t = await treeOf(virat, behind); check('a sire can stay not known with the grandsire behind', /Not known\s+Sire/.test(t) && /Gap Dada\s+Grandsire/.test(t))
const gapSire = (await virat.p.locator('#bloodline .tree a', { hasText: 'Gap Dada' }).first().getAttribute('href')).match(/\d+/)[0]
t = await treeOf(guest, behind); check('others see the unknown sire without a way to change it', /Not known\s+Sire/.test(t) && !t.includes('Add sire') && !(await guest.p.locator('a[href*="/behind/"]').count()))
await guest.go(`/horse/${behind}/behind/ss`); check('others cannot name the horses behind', !(await guest.p.locator('main form fieldset.pick').count()))
await virat.go('/horse/' + gapSire); check('a grandfoal is not counted as a foal', !(await virat.main()).includes('Gap Foal'))
await virat.go('/horses?q=Not+known'); check('no horse is named Not known', !(await virat.main()).includes('Gap Foal') && !(await virat.p.locator('main b', { hasText: /^Not known$/ }).count()))
await virat.go(`/horse/${behind}/behind/ds`); await virat.pick('Grandsire', { new: 'Gap Nana', year: '2009' }); await virat.send('Save'); t = await treeOf(virat, behind); check('the same for the dam', /Not known\s+Dam/.test(t) && t.includes('Gap Nana'))
await virat.go(`/horse/${gapSire}/parent/sire`); await virat.pick('Sire (father)', { id: behind }); await virat.send('Save'); check('an ancestor cannot be its own descendant', /descendant|younger|too young|must be/.test(await virat.p.locator('main form .err').innerText()))
await virat.go(`/horse/${behind}/behind/ss`); await virat.pick('Grandsire', { new: 'Gap Late', year: String(new Date().getFullYear() - 1) }); await virat.send('Save'); check('a horse too young is refused as an ancestor', (await virat.p.locator('main form .err').innerText()).includes('too young'))
await virat.go(`/horse/${behind}/behind/ds`); await virat.p.getByRole('button', { name: 'Remove Gap Nana' }).click(); await virat.p.locator('.confirm[open]').getByRole('button', { name: 'Yes, remove' }).click(); await virat.p.getByRole('button', { name: 'Remove Gap Nana' }).waitFor({ state: 'detached' }); check('an ancestor behind can be taken away', !(await treeOf(virat, behind)).includes('Gap Nana'))
await virat.go(`/horse/${behind}/parent/sire`); await virat.pick('Sire (father)', { new: 'Gap Veer', year: '2017' }); await virat.send('Save'); t = await treeOf(virat, behind); check('once the sire is known, the grandsire moves behind him', /Gap Veer\s+Sire/.test(t) && /Gap Dada\s+Grandsire/.test(t) && !/Not known\s+Sire/.test(t))
await virat.go(`/horse/${behind}/behind/ds`); await virat.pick('Grandsire', { id: raja }); await virat.send('Save')

await out.go('/'); await out.p.selectOption('.language select', 'hi'); await out.p.waitForFunction(() => document.documentElement.lang === 'hi'); await out.go('/?type=mare'); check('language changes the page', (await out.main()).includes('घोड़े'))
await guest.go('/settings'); await guest.p.locator('.langs [value=hi]').evaluate(e => e.click()); await guest.p.waitForFunction(() => document.documentElement.lang === 'hi'); await guest.go('/horse/' + prabhas); t = await guest.main(); check('language stays, in everyday words', t.includes('पिता') && !/\b(sire|dam|stallion|mare|colt|filly)\b/i.test(t))
const shut = ['/', '/horses?q=raja', '/?type=mare', '/ask', '/horse/' + prabhas, '/farms', farmPage, fairPage, '/login', '/register'], open = ['/', '/horses', '/discover', '/ask', '/ask?h=' + prabhas, '/horse/' + prabhas, '/horse/' + raja, '/farms', '/fairs', fairPage, farmPage], own = ['/less', '/notifications', '/level', '/post', '/horse/' + behind, `/horse/${behind}/parent/dam`, `/horse/${behind}/behind/ds`, farmPage, '/saved', '/saved/' + raja, '/approvals', `/horse/${gelding}/edit`, `/horse/${raja}/edit`, `/horse/${kingId}/coverings`, `/horse/${raja}/transfer`], third = ['/', '/add', '/profile', '/settings', '/requests', '/following', `/horse/${raja}/request`]
for (const u of [virat, rohit, out]) await u.p.setViewportSize({ width: 360, height: 740 })
await Promise.all([[out, shut], [guest, open], [virat, own], [rohit, third]].map(async ([u, paths]) => {
  for (const l of ['hi', 'mr', 'pa', 'gu', 'ta', 'te', 'kn', 'ml']) { if (u === out) { await u.go('/'); await u.p.selectOption('.language select', l) } else { await u.go('/settings'); await u.p.locator(`.langs [value=${l}]`).evaluate(e => e.click()) } await u.p.waitForFunction(l => document.documentElement.lang === l, l)
    for (const path of paths) { await u.go(path); await u.p.evaluate(() => document.querySelectorAll('[data-step], .tabpart').forEach(e => { e.hidden = false }))
      check(`fits a small phone in ${l} ${path}`, await u.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); const cut = await u.p.evaluate(tooWide); if (cut) console.log(l, path, cut); check(`no words are cut in ${l} ${path}`, !cut)
      const typed = await u.p.locator('.farmpage .place, .farmpage .story').allInnerTexts(), english = typed.reduce((x, y) => x.replace(y, ''), await u.main()).match(/\b(sire|dam|stallion|mare|colt|filly|gelding|the|your|add|save|choose)\b/gi); if (english) console.log(l, path, english.join()); check(`no English left in ${l} ${path}`, !english) } }
}))
await browser.close()
console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0)
