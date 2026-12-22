import { readFileSync, readdirSync } from 'node:fs'
import { AGES, HEIGHTS, KINDS } from '../domain/search.ts'
import { COLOURS } from '../domain/colours.ts'
import { REPORT_REASONS } from '../domain/reports.ts'
import { SHOW_CLASSES, SHOW_RESULTS } from '../domain/shows.ts'

const root = new URL('../', import.meta.url)
/** Every sentence the site asks the translator for: those written inside t(...), later(...) or Say(...), the answers of the forms, and the lists that are passed to it by name. */
export function sentences(): string[] {
  const all = new Set<string>()
  for (const dir of ['app', 'components', 'domain', 'server']) for (const f of readdirSync(new URL(dir, root), { recursive: true, encoding: 'utf8' }).filter(f => /\.tsx?$/.test(f))) {
    const code = readFileSync(new URL(`${dir}/${f}`, root), 'utf8')
    for (const m of code.matchAll(/(?<![\w.])(?:t|later|Say)\(/g)) {
      let depth = 1, i = m.index + m[0].length
      while (depth && i < code.length) {
        const c = code[i]
        if (c === "'" || c === '"') {
          let j = i + 1
          while (code[j] !== c) j += code[j] === '\\' ? 2 : 1
          const s = code.slice(i + 1, j).replace(/\\(.)/g, '$1')
          // Only sentences are shown to people; words such as 'sire' in a comparison are not.
          if (/^[A-Z{]|^(not registered|year only|year not known|birth date not known|born \{|now$)/.test(s)) all.add(s)
          i = j + 1; continue
        }
        if (c === '(') depth++
        if (c === ')') depth--
        i++
      }
    }
  }
  for (const f of readdirSync(new URL('server/actions', root))) for (const line of readFileSync(new URL('server/actions/' + f, root), 'utf8').split('\n')) {
    const ok = line.split(' ok: ')[1]
    if (ok) for (const m of ok.matchAll(/'([A-Z][^']+)'/g)) all.add(m[1])
  }
  const lists = [REPORT_REASONS, Object.values(KINDS), Object.values(AGES).map(a => a[0]), Object.values(HEIGHTS).map(a => a[0]), COLOURS.map(c => c.name), SHOW_CLASSES, SHOW_RESULTS, ['Stallion', 'Mare', 'Colt', 'Filly', 'Gelding', 'year not known',
    'DNA not verified', 'DNA report sent, not checked yet', 'DNA verified', 'DNA did not match', ...['Stallion', 'Mare'].flatMap(w => [`${w} owner verified`, `${w} owner not verified`, `${w} owner rejected this`])],
    [...readFileSync(new URL('domain/inbreeding.ts', root), 'utf8').matchAll(/'([A-Z][^']+\.)'/g)].map(m => m[1])]
  for (const s of lists.flat()) all.add(s)
  return [...all].sort()
}
