import { groundOf } from './colours.ts'

/** coat, shade, light, mane, points (dark lower legs), muzzle, hoof, and an optional pattern. */
type Coat = { a: string; b: string; l: string; m: string; p?: string; z: string; h: string; pattern?: 'patches' | 'dapples' | 'flecks' | 'greying'; patch?: string }
const COATS: Record<string, Coat> = {
  bay: { a: '#9a5426', b: '#6e3510', l: '#bd7140', m: '#1d1412', p: '#1d1412', z: '#2a1a16', h: '#2a2322' },
  chestnut: { a: '#b85c26', b: '#8a3f14', l: '#d98447', m: '#a24b1b', z: '#8d4a2c', h: '#6b5444' },
  piebald: { a: '#f1ede8', b: '#cfc6c2', l: '#ffffff', m: '#1c1a20', z: '#2b2529', h: '#5c5048', pattern: 'patches', patch: '#24222a' },
  skewbald: { a: '#f1ebe4', b: '#d3c5ba', l: '#ffffff', m: '#8f4119', z: '#a56a50', h: '#7a6454', pattern: 'patches', patch: '#a34d1e' },
  grey: { a: '#b4b9c4', b: '#838997', l: '#d9dde4', m: '#5b6070', p: '#6a6f7e', z: '#4d4f5a', h: '#3d3c42', pattern: 'dapples' },
  sanjab: { a: '#ece9e6', b: '#c6c1c2', l: '#ffffff', m: '#8b8f9c', z: '#6f6c74', h: '#6b6058', pattern: 'greying', patch: '#8b8f9d' },
  dun: { a: '#d9b77e', b: '#b28d53', l: '#ecd3a4', m: '#4a3421', p: '#5a402a', z: '#5a4434', h: '#3a302a' },
  white: { a: '#f7f1ea', b: '#dccfc7', l: '#ffffff', m: '#efe6db', z: '#e3a99c', h: '#c9ab8c' },
  'dark-bay': { a: '#4f2d20', b: '#321a13', l: '#744634', m: '#120c0c', p: '#120c0c', z: '#1f1412', h: '#201a1a' },
  brown: { a: '#5f3f2b', b: '#3f281a', l: '#82604a', m: '#140e0e', p: '#140e0e', z: '#5b3c2b', h: '#1e1818' },
  black: { a: '#2a2a33', b: '#17171e', l: '#50505f', m: '#0c0c12', z: '#17161b', h: '#1b1a1f' },
  'flea-bitten': { a: '#e6e2dd', b: '#bdb6b1', l: '#fbfaf8', m: '#c9c2bc', z: '#6b625f', h: '#5a5049', pattern: 'flecks' },
  palomino: { a: '#d79f4b', b: '#b27a2b', l: '#efc27a', m: '#fff1d2', z: '#a8764b', h: '#8a6d50' },
}
const PLAIN: Coat = { a: '#a596ad', b: '#85758f', l: '#beb1c5', m: '#6c5a78', z: '#76657f', h: '#5b4a66' }

const BODY = 'M102 38C92 38 84 44 78 52C66 64 52 76 42 88C36 94 31 99 31 105C31 111 35 114 40 114C44 118 51 118 55 113C64 109 74 106 84 103C94 101 102 96 106 89C112 98 112 112 108 128C104 146 106 164 114 180C120 194 134 206 152 212C178 222 212 224 240 218C262 213 280 206 296 208C318 204 335 190 335 166C335 144 324 126 304 119C286 113 268 118 250 122C228 126 204 126 188 118C180 112 176 104 170 92C160 66 138 38 102 38Z'
const NEAR = 'M150 190C146 214 147 232 150 250C151 258 150 264 151 270C152 284 152 296 151 306C149 312 147 316 143 322L136 340H161L162 324C164 318 165 312 164 306C164 294 165 282 167 270C169 262 170 254 172 246C178 230 186 214 190 190ZM268 176C262 200 270 218 286 230C298 240 306 250 308 262C308 280 306 294 304 306C302 313 299 318 296 323L289 340H314L316 325C318 318 319 312 318 306C320 292 323 278 326 264C328 254 326 246 323 238C321 226 333 200 335 168C320 150 290 150 268 176Z'
const FAR = 'M132 192C126 212 124 230 122 248C121 256 119 262 119 268C117 282 115 294 113 304C110 310 107 315 104 320L96 338H120L123 322C126 316 127 311 127 305C129 292 131 280 134 268C137 260 139 252 142 244C148 228 160 212 164 196ZM252 190C254 212 262 226 272 238C280 248 284 256 284 266C280 280 276 292 272 304C269 310 266 315 262 320L254 338H278L282 322C285 316 287 311 287 305C292 292 297 280 301 266C303 256 300 246 298 238L304 200Z'
const MANE = 'M100 36C122 28 150 48 166 78C174 94 182 108 194 118C188 128 180 134 170 138C172 128 170 124 166 120C162 130 154 136 146 138C150 126 148 118 146 112C142 118 136 122 130 122C134 110 132 98 128 88C126 76 118 60 100 52Z'
const PATCHES = 'M20 30H150C168 70 172 96 160 120C148 142 124 156 108 150C98 146 92 130 96 108L20 124ZM148 118C166 92 200 118 206 152C212 176 200 206 176 214C156 218 146 200 148 180C150 160 142 138 154 128ZM262 110C290 104 340 112 344 150C346 190 336 222 312 226C300 214 304 196 290 188C268 182 252 164 252 146C250 130 250 116 262 110Z'

/** The same scattered spots every time, so a drawing never changes between visits. */
function spots(n: number, r: [number, number], fill: string, opacity: number) {
  let s = 7, out = ''
  const next = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) out += `<circle cx="${(100 + next() * 235).toFixed(1)}" cy="${(60 + next() * 175).toFixed(1)}" r="${(r[0] + next() * (r[1] - r[0])).toFixed(1)}"/>`
  return `<g fill="${fill}" opacity="${opacity}">${out}</g>`
}
function pattern(c: Coat) {
  if (c.pattern === 'patches') return `<path fill="${c.patch}" d="${PATCHES}"/>`
  if (c.pattern === 'greying') return `<path fill="${c.patch}" opacity=".85" d="${PATCHES}"/>${spots(260, [.8, 2.4], c.a, .75)}`
  if (c.pattern === 'dapples') return `<g filter="url(#s)">${spots(110, [3.5, 7], c.l, .65)}</g>`
  if (c.pattern === 'flecks') return spots(240, [.6, 1.6], '#8a4a2a', .75)
  return ''
}
/** One Marwari horse, drawn in any coat. `head` crops to the head and neck, on a coloured ground. */
export function horseSvg(id: string, head = false) {
  const c = COATS[id] ?? PLAIN, { a, b, l, m, p, z, h } = c, box = head ? '14 -14 200 160' : '10 -4 380 352', patched = c.pattern === 'patches' || c.pattern === 'greying'
  const dark = patched ? 'opacity=".45" fill="#3a3038"' : `fill="${b}"`, light = patched ? .16 : .5
  const points = (y: number) => p ? `<path fill="url(#q)" d="M90 ${y}h250v110H90z"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${head ? 400 : 380}" height="${head ? 320 : 352}"${head ? ' preserveAspectRatio="xMidYMid slice"' : ''}><defs>
<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="345"><stop offset="0" stop-color="${l}"/><stop offset=".34" stop-color="${a}"/><stop offset=".62" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<linearGradient id="q" gradientUnits="userSpaceOnUse" x1="0" y1="238" x2="0" y2="274"><stop offset="0" stop-color="${p ?? a}" stop-opacity="0"/><stop offset="1" stop-color="${p ?? a}"/></linearGradient>
<radialGradient id="z" gradientUnits="userSpaceOnUse" cx="34" cy="106" r="30"><stop offset=".55" stop-color="${z}"/><stop offset="1" stop-color="${z}" stop-opacity="0"/></radialGradient>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter><filter id="w" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<clipPath id="c"><path d="${BODY}"/><path d="${NEAR}"/></clipPath><clipPath id="f"><path d="${FAR}"/></clipPath></defs>
${head ? `<path fill="${groundOf(id)}" d="M-60-60h400v300H-60z"/>` : '<ellipse cx="212" cy="341" rx="146" ry="5" opacity=".18"/>'}
<path fill="${m}" d="M316 124C338 112 356 128 360 156C365 192 356 226 366 262C370 280 364 296 354 306C352 292 348 286 342 282C338 292 334 296 330 298C334 262 326 232 328 200C329 172 328 150 316 138Z"/>
<g clip-path="url(#f)"><path fill="${b}" d="M90 180h230v170H90z"/>${points(238)}<path fill="${h}" d="M90 326h230v20H90z"/></g>
<path fill="${patched ? c.patch : b}" d="M111 38C105 29 104 14 107 3C115 10 124 22 117 39Z"/>
<g clip-path="url(#c)"><path fill="url(#g)" d="M20 20h330v330H20z"/>${pattern(c)}
<g filter="url(#w)"><g ${dark}><path opacity=".7" d="M110 190C140 214 190 214 240 206C268 202 280 200 292 214L280 236H120Z"/><path opacity=".6" d="M262 150C254 180 262 212 290 232C274 210 270 186 280 160Z"/><path opacity=".55" d="M176 130C156 150 142 180 148 214C158 186 172 158 190 142Z"/><path opacity=".7" d="M108 88C102 100 90 104 76 106C94 96 100 84 97 68C106 74 112 80 108 88Z"/></g><path fill="${l}" opacity="${light}" d="M206 136C230 130 256 134 268 142C250 156 222 158 206 150ZM296 128C314 130 324 144 326 160C312 156 300 144 296 128Z"/></g>
${points(238)}<path fill="${h}" d="M130 326h210v20H130z"/><path fill="url(#z)" d="M20 70h50v56H20z"/></g>
<path fill="${m}" d="${MANE}"/><path d="M112 42C134 50 148 72 156 100M126 46C146 58 158 82 174 112" stroke="${patched ? c.patch : l}" stroke-width="1.6" fill="none" opacity=".35" stroke-linecap="round"/>
<path fill="${patched ? c.patch : a}" d="M98 40C87 30 89 13 105 2C101 13 106 26 108 40Z"/><path fill="${patched ? '#000' : b}" opacity=".6" d="M100 36C94 28 96 18 101 10C99 20 102 28 104 37Z"/>
<path fill="${m}" d="M101 37C90 41 81 50 74 64C85 60 93 56 101 50Z"/>
<path fill="#120b0b" d="M72 70C75 64 82 62 87 66C84 72 78 74 72 70Z"/><circle cx="78" cy="67" r="1.3" fill="#fff"/>
<path d="M38 99C41 95 45 96 46 100M36 110C43 112 49 110 53 107" stroke="#120b0b" stroke-width="2" fill="none" stroke-linecap="round" opacity=".65"/></svg>`
}
