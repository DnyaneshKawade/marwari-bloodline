import { readFileSync, readdirSync } from 'node:fs'
import { AGES, KINDS } from '../domain/search.ts'
import { COLOURS } from '../domain/colours.ts'
import { SHOW_CLASSES, SHOW_RESULTS } from '../domain/shows.ts'

const root = new URL('../', import.meta.url)
/** Every sentence the site asks the translator for: those written inside t(...), and the lists that are passed to it by name. */
export function sentences(): string[] {
  const all = new Set<string>()
  for (const dir of ['app', 'components', 'domain']) for (const f of readdirSync(new URL(dir, root), { recursive: true, encoding: 'utf8' }).filter(f => /\.tsx?$/.test(f))) {
    const code = readFileSync(new URL(`${dir}/${f}`, root), 'utf8')
    for (const m of code.matchAll(/(?<![\w.])t\(/g)) {
      let depth = 1, i = m.index + 2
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
  const lists = [Object.values(KINDS), Object.values(AGES).map(a => a[0]), COLOURS.map(c => c.name), SHOW_CLASSES, SHOW_RESULTS, ['Any age', 'Stallion', 'Mare', 'Colt', 'Filly', 'Gelding', 'year not known',
    'DNA not verified', 'DNA report sent, not checked yet', 'DNA verified', 'DNA did not match', ...['Stallion', 'Mare'].flatMap(w => [`${w} owner verified`, `${w} owner not verified`, `${w} owner rejected this`])],
    [...readFileSync(new URL('domain/inbreeding.ts', root), 'utf8').matchAll(/'([A-Z][^']+\.)'/g)].map(m => m[1])]
  for (const s of lists.flat()) all.add(s)
  return [...all].sort()
}
