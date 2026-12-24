import { NO_WISH, isColour, isWish, readWish, type Place, type Wish } from './find.ts'
import { key, set } from './words.ts'

/** Reads a question about a bloodline, in English or Hinglish: which horses, and which relation. Knows no facts, so it can be tested without a database. */

/** 's' is the sire, 'sd' the sire's dam. */
export type Path = string
export type End = { do: 'foals'; sex?: 'male' | 'female' } | { do: 'grandfoals'; sex?: 'male' | 'female'; via?: 'sire' | 'dam'; great?: boolean } | { do: 'siblings'; only?: 'full' | 'half'; sex?: 'male' | 'female' } | { do: 'tree' }
export type Ask =
  | { do: 'family'; paths: Path[]; end?: End; facts?: Fact[] } // of one horse: these ancestors, or what the end asks of them, or details of them
  | { do: 'facts'; facts: Fact[] } // details of the horses that are named
  | { do: 'related' } | { do: 'common' } // of two horses
  | { do: 'word'; word: string }
  | { do: 'which' } // a relation, but no horse
  | { do: 'no' }
/** A detail of one horse. */
export type Fact = 'colour' | 'height' | 'age' | 'owner' | 'breeder' | 'place' | 'stud' | 'dna' | 'late' | 'type' | 'owners' | 'shows' | 'infoal' | 'contact' | 'coverings' | 'chip' | 'markings' | 'about' | 'listed' | 'summary' | 'photo' | 'sale'
/** A part of the question: one word that this file knows, or a horse. sure: the whole name is in the register. */
export type Part = { word: string } | { name: string; sure: boolean }


const PARENTS: Record<string, Path[]> = {}
for (const [words, paths] of [
  ['sire sires father dad papa baap bap baapu pita pitaji abba sired', 's'], ['dam dams mother mom mummy maa ma mata mataji ammi maata', 'd'], ['parents parent', 's d'],
  ['dada dadaji', 'ss'], ['dadi dadiji', 'sd'], ['nana nanaji damsire', 'ds'], ['nani naniji', 'dd'],
  ['grandsire grandsires grandfather grandfathers grandpa', 'ss ds'], ['granddam granddams grandmother grandmothers grandma', 'sd dd'], ['grandparents grandparent', 'ss sd ds dd'],
  ['greatgrandsire greatgrandsires greatgrandfather greatgrandfathers greatgrandpa', 'sss sds dss dds'], ['greatgranddam greatgranddams greatgrandmother greatgrandmothers greatgrandma', 'ssd sdd dsd ddd'], ['greatgrandparents greatgrandparent', 'sss ssd sds sdd dss dsd dds ddd'],
  ['greatgreatgrandsire greatgreatgrandfather', 'ssss ssds sdss sdds dsss dsds ddss ddds'], ['greatgreatgranddam greatgreatgrandmother', 'sssd ssdd sdsd sddd dssd dsdd ddsd dddd'], ['pardada pardadaji', 'sss'], ['pardadi pardadiji', 'ssd'], ['parnana parnanaji', 'dds'], ['parnani parnaniji', 'ddd'],
]) for (const w of set(words)) PARENTS[w] = paths.split(' ')

const FOALS = set('foal foals offspring progeny child children kid kids get produce bachcha bachche bachchi bachchiyan bachchon bachon bachcho aulad santan paida'), SONS = set('son sons colt colts beta bete beton ladka ladke'), DAUGHTERS = set('daughter daughters filly fillies beti betiyan betiyon betiya ladki ladkiyan')
type Grand = Omit<Extract<End, { do: 'grandfoals' }>, 'do'>
const GRANDFOALS: Record<string, Grand> = {}
for (const [words, what] of [
  ['grandchild grandchildren grandfoal grandfoals', {}], ['grandson grandsons', { sex: 'male' }], ['granddaughter granddaughters', { sex: 'female' }],
  ['pota pote poton', { sex: 'male', via: 'sire' }], ['poti potiyan potiyon', { sex: 'female', via: 'sire' }], ['nati nawasa nawase navasa navase', { sex: 'male', via: 'dam' }], ['natin nawasi navasi nawasiyan', { sex: 'female', via: 'dam' }],
  ['greatgrandchild greatgrandchildren greatgrandfoal greatgrandfoals', { great: true }], ['greatgrandson greatgrandsons', { great: true, sex: 'male' }], ['greatgranddaughter greatgranddaughters', { great: true, sex: 'female' }],
  ['parpota parpote padpota padpote', { great: true, sex: 'male', via: 'sire' }], ['parpoti parpotiyan padpoti', { great: true, sex: 'female', via: 'sire' }],
] as [string, Grand][]) for (const w of set(words)) GRANDFOALS[w] = what
/** Brothers and sisters of the sire or the dam: whose, and which. */
const UNCLES: Record<string, [Path[], 'male' | 'female']> = {}
for (const [words, paths, sex] of [
  ['uncle uncles', 's d', 'male'], ['aunt aunts aunty aunties', 's d', 'female'], ['chacha chache chachaji kaka tau tauji taya', 's', 'male'], ['bua buaji bhua phupi fufi', 's', 'female'],
  ['mama mamaji mame', 'd', 'male'], ['mausi mausiji masi maasi', 'd', 'female'],
] as [string, string, 'male' | 'female'][]) for (const w of set(words)) UNCLES[w] = [paths.split(' '), sex]
const SIBLINGS = set('sibling siblings brother brothers sister sisters behan behen bahan bahen behne behnen bhai'), FULL = set('full sage saga sagi'), HALF = set('half sautele sautela sauteli')
const TREE = set('bloodline bloodlines pedigree pedigrees tree ancestor ancestors ancestry lineage line lines family khandan khandaan vansh vanshavali purvaj generation generations pidhi pidhiyan peedhi nasl chart')
const RELATED = set('related common relation relationship rishta rishtedar rishtedari')
const OF = set("'s of ka ke ki"), JOIN = set('aur and x or tatha ya')
/** Asks for something the bloodline does not hold. */
const OTHER = set('price prices cost rate kimat keemat bechna bikau bikega paisa paise rupees sell buy sale khareedna weather mausam food khana khilana feed bimari ilaj doctor vaccine transfer register login password race')
const FACTS: Record<string, Fact> = {}
for (const [fact, words] of [['colour', 'colour color rang'], ['height', 'height unchai oonchai uchai lambai kad tall lamba lambi'], ['age', 'saal sal age old umar umr born kab janam janm'], ['owner', 'owner owners owns own owned malik'], ['breeder', 'breeder breeders bred'], ['place', 'kahan kaha where location jagah'], ['stud', 'fee fees charge charges covering stud breeding available'], ['dna', 'dna'], ['owners', 'pastowners'], ['shows', 'showrecord'], ['infoal', 'infoal'], ['contact', 'contactno'], ['coverings', 'coverlist'], ['chip', 'microchip'], ['markings', 'markings'], ['about', 'description'], ['listed', 'listedby'], ['summary', 'summary'], ['photo', 'photo photos tasveer picture pictures'], ['sale', 'onsale saleprice'], ['late', 'zinda jinda alive dead died living guzar gujar']] as [Fact, string][]) for (const w of set(words)) FACTS[w] = fact
const MEANING = set('matlab mean means meaning define definition kehte kehta kahte')
/** Words that only ask to be shown something. */
const SHOW = set('late swargiya who whos what whats is are the a an me show tell give list about all please of for in s kaun kon kaunsa kya hai hain h he ho ka ke ki batao bata batao do de dena dikhao dikha dikhaiye bataiye bare mein me jankari info information details detail poori puri pura full horse ghoda ghode ghodi bhai yaar yar bro sir ji zara jara mujhe hame')
const STOP = set('jin jinhone jis jisne unhone usne unhe usko isko sirf baar sabhi kuch rehta rehte rehti rahta rahte history kab hain kyunki abhi ab please list kiya kiye kitni batana dijiye chal raha rahi rahe total koi was were does do did has have had any many much how which whom whose that this these those to by from with same out name names naam sa si se kis kiska kiski kiske kisne kisi kise kitne kitna kitni kaunsi kaunse konsa konsi konse kahan where not nahi na ko ne tha the thi diye diya di hua hue hui hota hoti hote ek hi bhi verified verify confirmed check can could you your i my we us know want would like tum aap apna mera meri mere sakte sakta sakti chahiye karo kar raha register record recorded data mare mares stallion stallions horses animal other between their there on it its then than kaise each also both full half paternal maternal side first last hello hi namaste ok thanks kind type gen gens teen char tak until back whether actually really am be been could should let see find search get india bharat marwari')
/** Words of conditions such as "under 5 years" or "65 inch se lamba". */
const CONDITION = set('under below above over least most minimum maximum max min within upto up more less older younger taller shorter tallest oldest youngest cheapest shortest highest lowest expensive short lambe unche uncha unchi chota chote choti bade bada badi kam zyada jyada jada adhik upar neeche niche andar tak pehle baad after before since sabse sasta saste sasti mehnga mehnge purana purane jawan inch inches cm hand hands hath saal sal varsh years year yrs mahine mahina months month hazar hajar thousand lakh lac rs rupaye rupay service farm farms test tested near paas pas wala wale wali sirf only if any new unme inme unmein inmein among them these ghodiyan ghodiyon ghodiya jo when jiski jiska jiske jinki jinka jinke district jila zila report reports bachheri bachhere bachhera whose wise bina without except siwa excluding geldings gelding khassi some number total')

/** "Meera" is a name, though double letters do not count elsewhere and "mera" means mine. */
const known = (w: string) => { const k = key(w); return !w.startsWith('mee') && (/^\d+(?:\.\d+)?$/.test(w) || Object.hasOwn(FACTS, k) || Object.hasOwn(PARENTS, k) || Object.hasOwn(GRANDFOALS, k) || Object.hasOwn(UNCLES, k) || [FOALS, SONS, DAUGHTERS, SIBLINGS, FULL, HALF, TREE, RELATED, OF, JOIN, OTHER, MEANING, SHOW, STOP, CONDITION].some(s => s.has(k))) }

/** Words that only Hinglish has. One is enough to answer in Hinglish. */
const HINGLISH = set('ka ke ki kaun kon kaunsa kaunsi hai hain h kya baap bap maa ma pita mata dada dadi nana nani pardada pardadi parnana parnani poti potiyan nati natin nawasa nawase nawasi parpota parpoti chacha tau bua mama mausi bachcha bachche beta bete beti betiyan bhai behen behan aur batao bata dikhao naam rishta khandan pidhi vanshavali matlab kis kiska kiski kiske kitne kitni se uska uski uske iska iski iske aulad pota pote ghoda ghodi ghode ghodiyan mein me tha thi aaj se tak wala wale wali saal kale kala kali safed rang umar umr malik kahan kitna sabse zyada kam lamba lambe unchai jo ya sasta saste sasti mehnga hazar mahine')
/** The language of a question as it was typed, before its words are joined to those this file knows. */
export const isHinglish = (question: string) => question.toLowerCase().split(/[^a-z]+/).some(w => !w.startsWith('mee') && (HINGLISH.has(key(w)) || TYPED.has(w)))
const TYPED = new Set('kaise kese kab kisne kisko kitna uske naye naya nayi mera mere meri mujhe chahiye kiya kiye hua hue gabhin purana purani purane sabhi wahan yahan degi dega baki jude juda kaha wo woh karo dikhaiye'.split(' '))
export const inHinglish = (parts: Part[]) => parts.some(p => 'word' in p && HINGLISH.has(key(p.word)))

/** "Uska" and its like: the horse or member of the last answer. */
export const THEIRS = /\b(?:uska|uski|uske|iska|iski|iske|its|his|her|their|unka|unki|unke|is ghode|is ghodi|this horse|is farm|this farm|this member|is member)\b/g
/** Splits a question into words. about: the public ID of the horse that "uska" or "its" stands for. */
export function wordsOf(question: string, about = '') {
  let s = ` ${question.normalize('NFKC').toLowerCase().replace(/[’‘`]/g, "'").replace(/×/g, ' x ').replace(/(\d),(?=\d{2,3}\b)/g, '$1').replace(/₹|\b(?:rs|inr)\.?(?=\s?\d)/g, ' rs ').replace(/(\d)\s?(?:"|”|'')/g, '$1 inch ').replace(/(\d)\s?[-–]\s?(?=\d)/g, '$1 to ').replace(/(\d)k\b/g, '$1 thousand').replace(/(\d)\+\s?(inch|inches|cm|years?|saal)?/g, '$1 $2 or more ').replace(/(\d)(?=(?:inch|inches|cm|saal|sal|years?|yrs?|lakh|hazaa?r|hands?|months?)\b)/g, '$1 ').replace(/\bmbr[\s-]*0*(\d+)/g, ' mbr$1 ')} `
  if (about) s = s.replace(THEIRS, ` ${about.toLowerCase().replace(/^mbr-0*/, 'mbr')} 's `)
  for (const [from, to] of [
    // Without this, daam (price) and dam would be one word.
    [/\bdaam\b/g, 'price'], [/\bkiske pass?\b|\bkiske paas\b|\b(?:kis|kaunse|konse|which|what) (?:stud )?farm\b/g, 'owner'], [/'s\b/g, " 's "], [/(?:(?!(?<=\d)\.\d)[^\p{L}\p{M}\p{N}'])+/gu, ' '], [/ '(?!s )|'(?= )/g, ' '],
    [/\bgrand (?=sire|dam|father|mother|parent|child|son|daughter|foal)/g, 'grand'], [/\bgreat great grand/g, 'greatgreatgrand'], [/\bgreat grand/g, 'greatgrand'], [/\bpaternal grand(?:sire|father)\b/g, 'dada'], [/\bmaternal grand(?:sire|father)\b/g, 'damsire'], [/\bpaternal grand(?:dam|mother)\b/g, 'dadi'], [/\bmaternal grand(?:dam|mother)\b/g, 'nani'], [/\b(?:dam|broodmare) sire\b/g, 'damsire'],
    // Several words that ask for one detail become one word.
    [/\b(?:pehle (?:ka |ke )?(?:malik|owners?)|puran[aei] (?:malik|owners?)|(?:previous|past|earlier|former|old) owners?|owner(?:ship)? history|malik(?:on)? ki history|(?:kitne|sab|sabhi|all) (?:malik|owners)|(?:owner|malik)s? (?:list|record)|pehle kis(?:ka|ki|ke) th[aei]|(?:kitni baar|kab|kisko|kis ko|kisne|kis ne) (?:bik[aei]|becha|kh?are?eda|kharida)(?: gaya)?|(?:when|how (?:often|many times)) (?:was|has) (?=.*\bsold\b)|(?:been )?sold)\b/g, 'pastowners'],
    [/\b(?:show records?|shows|(?:kaunsa|kaunse|konsa|konse|kis|which|what|koi|any|horse) show(?! me)|jeet(?:[aei]|ne(?: wal[aei])?)|jit[ai]|won|winners|awards?|troph(?:y|ies)|prizes?|inaam|medals?|championship|champions?(?= (?:ghod|horse|stallion|mare|kaun|bana|hai))|(?<=\bkaun |\bwhich )champion)\b/g, 'showrecord'],
    [/\b(?:in foal(?: to)?|gabhin|gyabhin|gaabhin|garbh[wv]ati|pregnant|due date|foaling date|byay?egi|expecting|kab (?:bachcha |foal )?degi)\b/g, 'infoal'],
    [/\b(?:micro ?chip|chip)(?: number| no)?\b/g, 'microchip'],
    [/\b(?:(?:contact|phone|mobile|whatsapp|ph)(?: number| no| num| details?)?|number(?= (?:do|dena|de|kya|batao|bata|chahiye|dikhao|hai|please)\b| *$)|(?<=(?:ka|ki|ke|'s) )number|(?:kaise |how to )?(?:baat|contact|call) (?:kar\w*|kaise))\b/g, 'contactno'], [/\bcontactno(?: (?:ka|ki|ke|number|no))? contactno\b/g, 'contactno'],
    [/\b(?:covering (?:register|records?|list)|(?:kitni|how many) coverings?|coverings)\b/g, 'coverlist'], [/\bmarkings?\b/g, 'markings'],
    [/\b(?:kisne|kis ne) (?:dala|daala|add|list|register)(?: ki?ya)?\b|\blisted(?: by)?\b|\badded by\b|\blist (?:ki?ye|ki?ya)\b/g, 'listedby'],
    [/\b(?:ke|k) ba?are? (?:mein|me|main|mai)(?: sab kuch| sab)?\b|\bki (?:poori |puri |sari |saari |full )?(?:jaa?nkari|details?|info|information)\b|\b(?:tell me|everything|know|details?) about\b|\bfull details?(?: of)?\b|\bdetails? of\b|\bprofile\b|\bsab kuch\b|\bcompare\b|\bvs\b|\bversus\b/g, 'summary'],
    [/\bsired by (?=which|what|who|kis|kaun)/g, 'sire '], [/\bsired by\b/g, 'foals of'], [/\b(?:horses|horse|foals|by) by\b/g, 'foals of'], [/\b(did|does|has|have|ne) (.+?) sired?\b/g, '$1 $2 foals'], [/\bborn (?:to|of|from|by)\b/g, 'foals of'], [/\bsired (?=which|what|kis|kitne|how)/g, "'s foals "],
    [/\b(?:available )?(?:for|on) sale\b|\bbikaa?u\b|\bbik(?:ne|ri) (?:ke liye|wal[aei]|par|pe|mein|me)(?: available)?\b|\bbech(?:ne ke liye|ne wal[aei]| rahe)\b|\b(?:want|like|looking) to buy\b|\bto buy\b|\bkh?are?ed(?:na|ne)(?: (?:hai|ke liye|chahta|chahiye))*\b/g, 'onsale'],
  ] as [RegExp, string][]) s = s.replace(from, to)
  // A price is that of the horse, unless the question is about a covering.
  if (!/\b(?:covering|stud|fees?|charges?|breeding)\b/.test(s)) s = s.replace(/\b(?:prices?|kimat|keemat|rate|cost)\b/g, 'saleprice')
  return s.trim().split(/\s+/).filter(Boolean).slice(0, 60)
}

const LONGEST = 5
/** Words of the question that a name can end with, as in "Sewadiya Math Stallion" or "Sultan 2". */
const LAST = set('stallion mare colt filly horse ghoda ghodi')
const mayEnd = (w: string) => !known(w) || LAST.has(key(w)) || /^\d+$/.test(w)
/** Every run of words that could be a name: it starts with a word that is not part of the question itself. */
export function possibleNames(words: string[]) {
  const all = new Set<string>()
  words.forEach((w, i) => { if (!known(w)) for (let n = 1; n <= LONGEST && i + n <= words.length; n++) if (mayEnd(words[i + n - 1])) all.add(words.slice(i, i + n).join(' ')) })
  return [...all]
}
/** Finds the names, longest first. An unknown word right beside a name makes it unsure: "Sultan Khan" is not Sultan. */
export function partsOf(words: string[], isName: (s: string) => boolean): Part[] {
  const at: (Part | null | undefined)[] = words.map(() => undefined)
  for (let n = Math.min(LONGEST, words.length); n; n--) for (let i = 0; i + n <= words.length; i++) {
    const run = words.slice(i, i + n), name = run.join(' ')
    if (known(run[0]) || !mayEnd(run[n - 1]) || at.slice(i, i + n).some(x => x !== undefined) || !isName(name)) continue
    at[i] = { name, sure: true }; at.fill(null, i + 1, i + n)
  }
  const parts: Part[] = []
  let loose: { name: string; sure: boolean }[] = []
  const flush = () => { if (loose.some(p => !p.sure)) parts.push({ name: loose.map(p => p.name).join(' '), sure: false }); else parts.push(...loose); loose = [] }
  words.forEach((w, i) => { const p = at[i]; if (p && 'name' in p) loose.push(p); else if (p === undefined) { if (known(w)) { flush(); parts.push({ word: w }) } else loose.push({ name: w, sure: false }) } })
  flush()
  return parts
}

/** "pota aur nawasa" asks for every grandson: only what both words say stays. */
const both = (a: Extract<End, { do: 'grandfoals' }>, b: Extract<End, { do: 'grandfoals' }>): End => ({ do: 'grandfoals', ...(a.sex === b.sex && a.sex && { sex: a.sex }), ...(a.via === b.via && a.via && { via: a.via }), ...(a.great && b.great && { great: true }) })

type Step = { paths?: Path[]; end?: End }
/** Whether a word names a relation. */
export const isRelation = (w: string) => { const k = key(w); return Object.hasOwn(PARENTS, k) || Object.hasOwn(GRANDFOALS, k) || Object.hasOwn(UNCLES, k) || [FOALS, SONS, DAUGHTERS, SIBLINGS, TREE, RELATED].some(s => s.has(k)) }
export const isKnown = known, isRefused = (w: string) => OTHER.has(key(w)), isFact = (w: string) => Object.hasOwn(FACTS, key(w)), isOf = (w: string) => OF.has(key(w)) || key(w) === 'by'
const TYPES = set('stallion mare gelding')
/** The relation that these parts ask for. extra: details that a condition beside a name asks for, as in "Is Sultan black?". */
export function understand(parts: Part[], extra: Fact[] = []): Ask {
  const words = parts.flatMap(p => 'word' in p ? [key(p.word)] : []), names = parts.filter(p => 'name' in p).length, has = (s: Set<string>) => words.some(w => s.has(w)), text = ` ${words.join(' ')} `
  const pick = has(FULL) && !has(HALF) && has(SIBLINGS) ? 'full' as const : has(HALF) ? 'half' as const : undefined
  const whose = /\b(?:kis|kiska|kiski|kiske|whose)\b/.test(text), foalWord = (w: string) => FOALS.has(w) || SONS.has(w) || DAUGHTERS.has(w), parentWord = has(new Set(Object.keys(PARENTS)))
  const step = (w: string, before: string): Step | null => {
    if (Object.hasOwn(PARENTS, w)) return whose && !has(FOALS) && !has(SONS) && !has(DAUGHTERS) && names === 1 ? { end: { do: 'foals' } } : { paths: PARENTS[w] }
    if (foalWord(w)) return whose ? { paths: ['s', 'd'] } : { end: { do: 'foals', ...(SONS.has(w) && { sex: 'male' as const }), ...(DAUGHTERS.has(w) && { sex: 'female' as const }) } }
    if (Object.hasOwn(GRANDFOALS, w)) return { end: { do: 'grandfoals', ...GRANDFOALS[w] } }
    if (Object.hasOwn(UNCLES, w)) return { paths: UNCLES[w][0], end: { do: 'siblings', only: pick, sex: UNCLES[w][1] } }
    // "bhai" is also how one speaks to a friend.
    if (SIBLINGS.has(w)) return w === 'bhai' && !OF.has(before) && !HALF.has(before) && !FULL.has(before) && !SIBLINGS.has(before) ? null : { end: { do: 'siblings', only: pick } }
    if (TREE.has(w)) return { end: { do: 'tree' } }
    return null
  }
  const meaning = has(MEANING) || / kya hot[aie] | what (?:is|are) an? /.test(text), first = words.findIndex(w => step(w, 'ka')), facts = [...new Set([...parts.flatMap((p, i) => { const next = parts[i + 1]; return 'word' in p && Object.hasOwn(FACTS, key(p.word)) && !(next && 'word' in next && next.word === 'farm') ? [FACTS[key(p.word)]] : [] }), ...extra])]
  if (!names) return meaning && first >= 0 ? { do: 'word', word: words[first] } : meaning && has(TYPES) ? { do: 'word', word: words.find(w => TYPES.has(w))! } : facts.length && first < 0 && !has(OTHER) ? { do: 'which' } : first >= 0 && !has(OTHER) ? { do: 'which' } : { do: 'no' }
  if (has(OTHER) || / kitn[eai] (?:ka|ki|ke|me) /.test(text)) return { do: 'no' }

  const where = parts.flatMap((p, i) => 'name' in p ? [i] : [])
  if (names > 1 && facts.length && first < 0 && !has(RELATED)) return facts.includes('stud') ? { do: 'no' } : { do: 'facts', facts }
  if (names > 1) {
    const between = parts.slice(where[0] + 1, where[1]), joined = between.length > 0 && between.every(p => 'word' in p && JOIN.has(key(p.word))), outOf = between.map(p => 'word' in p ? p.word : '').join(' ').endsWith('out of')
    if ((joined || outOf) && (has(FOALS) || has(SONS) || has(DAUGHTERS))) return { do: 'common' }
    return parts.length === names || first >= 0 || has(RELATED) || joined || outOf || / (?:is|was) by | by $/.test(text) || between.some(p => 'word' in p && p.word === 'by') ? { do: 'related' } : { do: 'no' }
  }

  // "Badal kis ghodi ka bachcha hai", "Which mare is Badal out of?", but "out of Chandni" asks for her foals.
  const target = /\b(?:which|what|kis|kaunsi|konsi|kaunsa|konsa) (mare|ghodi|stalion|ghode)\b/.exec(text), next = parts[where[0] - 1], outOf = / out of /.test(text) && next && 'word' in next && next.word === 'of'
  if (outOf && !parentWord) return { do: 'family', paths: [''], end: { do: 'foals' } }
  if (target && !parentWord) return { do: 'family', paths: [target[1] === 'mare' || target[1] === 'ghodi' ? 'd' : 's'] }

  // Words side by side or joined by "and" ask for both; "ka" or "of" between them leads one step further.
  const steps = (list: Part[], start: string) => {
    const out: Step[] = []
    let apart = true
    list.forEach((p, i) => {
      if (!('word' in p)) return
      const w = key(p.word), before = list[i - 1], s = step(w, before && 'word' in before ? key(before.word) : i ? '' : start), last = out.at(-1)
      if (s) { if (last && !apart && last.paths && s.paths && !last.end && !s.end) last.paths = [...new Set([...last.paths, ...s.paths])].sort().reverse(); else if (last?.end && s.end?.do === last.end.do && (!apart || s.end.do !== 'foals')) { if (last.end.do === 'foals') last.end = { do: 'foals' }; if (last.end.do === 'grandfoals') last.end = both(last.end, s.end as typeof last.end); if (last.end.do === 'siblings' && s.paths) { last.paths = [...new Set([...last.paths ?? [], ...s.paths])]; last.end = { do: 'siblings', only: pick, ...(last.end.sex === (s.end as typeof last.end).sex && { sex: last.end.sex }) } } } else out.push({ ...s }); apart = false }
      else if (!JOIN.has(w) && !FULL.has(w) && !HALF.has(w)) apart = true
    })
    return out
  }
  const after = steps(parts.slice(where[0] + 1), 'ka'), all = [...after, ...steps(parts.slice(0, where[0]), '').reverse()]
  if (!all.length && facts.length) return { do: 'facts', facts }
  if (!all.length) return words.every(w => SHOW.has(w)) ? { do: 'family', paths: [''], end: { do: 'tree' } } : { do: 'no' }
  let paths = ['']
  const ends: End[] = []
  for (const s of all) { if (s.paths) { if (ends.length) return { do: 'no' }; paths = paths.flatMap(p => s.paths!.map(q => p + q)) } if (s.end) ends.push(s.end) }
  if (ends.length === 2 && ends[0].do === ends[1].do) {
    // "Sultan ke bachche ke bachche", but "ancestors of Heera for 3 generations" says one thing twice.
    if (after.filter(s => s.end?.do === 'foals').length === 2) return { do: 'family', paths, end: { do: 'grandfoals' } }
    ends.pop()
  }
  if (ends.length > 1 || paths.some(p => p.length > 4)) return { do: 'no' }
  // "Horses with the same sire as Raja"
  if (!ends.length && has(new Set(['same'])) || / ek hi /.test(text) && !ends.length) return { do: 'family', paths, end: { do: 'foals' } }
  return { do: 'family', paths, ...(ends[0] && { end: ends[0] }), ...(facts.length && { facts }) }
}

export type Question = { ask: Ask | { do: 'find' } | { do: 'not' }; wish: Wish; parts: Part[]; hinglish: boolean; /** Words that were left out, because nothing is known about them. */ lost: string[] }
/** Reads a whole question. isName: a horse has this name. people: a name that is no horse's may be that of an owner or a farm. */
export function readQuestion(words: string[], isName: (s: string) => boolean, places: (name: string, sure: boolean) => Place[]): Question {
  const areas = places, year = words.some(w => /^(?:19|20)\d\d$/.test(w))
  places = (name, sure) => known(name) ? [] : areas(name, sure)
  const relation = words.some((w, i) => isRelation(w) && !(year && w === 'paida') && !/^(?:colt|filly|fillies)s?$/.test(w) && !(w === 'bhai' && !isOf(words[i - 1] ?? ''))), detail = words.some(isFact)
  // A word such as "Kali" or "Sagar" can be a horse, a colour or a place. It is a horse where a relation or a detail of it is asked.
  const mine = new Set<number>(), condition = (w: string) => isColour(w) || known(w) || places(w, true).length > 0
  for (let n = Math.min(LONGEST, words.length); n; n--) for (let i = 0; i + n <= words.length; i++) {
    const run = words.slice(i, i + n)
    if (run.some((_, j) => mine.has(i + j)) || known(run[0]) || !mayEnd(run[n - 1]) || !isName(run.join(' '))) continue
    const next = words[i + n] ?? '', prev = words[i - 1] ?? '', inside = /^(?:mein|me|main)$/.test(next) || /^(?:in|near)$/.test(prev)
    if (run.every(condition) && !(n === words.length || !inside && (relation || detail) && (isOf(next) || isOf(prev) || words.some(w => RELATED.has(key(w)))))) continue
    run.forEach((_, j) => mine.add(i + j))
  }
  const { wish, used, types } = readWish(words, i => mine.has(i), places), hinglish = inHinglish(words.map(w => ({ word: w })))
  // Words of a condition stay apart from the names beside them. Types and "stud" are words that the relations read too.
  const left = words.map((w, i) => used.has(i) && !known(w) ? 'with' : w), all = partsOf(left, isName), names = all.flatMap(p => 'name' in p ? [p] : []), sure = names.some(p => p.sure)
  const wanted: Wish = { ...wish }, text = words.map(key).join(' ')
  if (!names.length || !relation && !sure) {
    const plain = understand(all.filter(p => 'word' in p))
    if (plain.do === 'word') return { ask: plain, wish: NO_WISH, parts: all, hinglish, lost: [] }
    if (all.some(p => 'word' in p && isRefused(p.word)) || relation && wish.sort !== 'foals') return { ask: understand(all), wish: NO_WISH, parts: all, hinglish, lost: [] }
    // "Stallions without DNA" would be answered with the opposite.
    if (isWish(wish) && words.some((w, i) => /^(?:without|unverified|except|bina|siwa|excluding|not)$/.test(w) || w === 'nahi' && used.has(i - 1))) return { ask: { do: 'not' }, wish: NO_WISH, parts: all, hinglish, lost: [] }
    const at = words.findIndex(w => names[0]?.name.split(' ')[0] === w), after = names[0] ? words.slice(at + names[0].name.split(' ').length).filter(w => !/^(?:ji|sir|sahab|sahib|bhai)$/.test(w)) : [], before = words[at - 1] ?? ''
    const owned = names.length === 1 && names[0].name.split(' ').length <= 4 && (/^(?:ke|ki|ka|'s|farm|stud|wal[aei])$/.test(after[0] ?? '') || /^(?:of|by|from)$/.test(before)) && (isWish(wish) || /\b(?:ghod[aei]|ghodiyan|horses?)\b/.test(text))
    if (owned) return { ask: { do: 'find' }, wish: { ...wish, q: names[0].name }, parts: all, hinglish, lost: [] }
    if (isWish(wish) && names.reduce((n, p) => n + p.name.split(' ').length, 0) <= 2) return { ask: { do: 'find' }, wish, parts: all, hinglish, lost: names.map(p => p.name) }
    if (!names.length || isWish(wish)) return { ask: understand(all), wish: NO_WISH, parts: all, hinglish, lost: [] }
  }
  // "Sultan stallion ke bachche" says what Sultan is, and "kis ghodi ka" asks for the dam: neither narrows a list.
  const beside = types.every(i => mine.has(i - 1) || mine.has(i + 1) || words[i].startsWith('ghod') || /^(?:colt|filly|fillies)s?$/.test(words[i]))
  if (beside) wanted.type = []
  const extra: Fact[] = [...wish.colour.length ? ['colour' as const] : [], ...wish.height ? ['height' as const] : [], ...wish.age || wish.born ? ['age' as const] : [], ...wish.place.length ? ['place' as const] : [], ...wish.stud || wish.fee ? ['stud' as const] : [], ...wish.dna ? ['dna' as const] : [], ...wish.sale ? ['sale' as const] : [], ...wish.type.length && /^(?:is|kya)\b|\bhai$/.test(text) ? ['type' as const] : []]
  const ask = understand(all, relation ? [] : extra)
  // "About" adds nothing beside another detail or a list, and who can be called need not be named twice.
  if ('facts' in ask && ask.facts) { const f = ask.facts; ask.facts = f.filter(x => !(x === 'summary' && (f.length > 1 || ask.do === 'family' && ask.end)) && !(x === 'owner' && f.some(y => y === 'contact' || y === 'owners')) && !(x === 'stud' && f.includes('coverings')) && !(x === 'type' && f.length > 1)); if (ask.do === 'family' && !ask.facts.length) delete ask.facts }
  const list = ask.do === 'family' && ask.end && ask.end.do !== 'tree'
  // What narrows a list is not asked about it too.
  if (list && ask.facts) ask.facts = ask.facts.filter(f => !extra.includes(f))
  return { ask, wish: list ? wanted : NO_WISH, parts: all, hinglish, lost: [] }
}
