import { Speak } from '@/components/Speak'
import type { Metadata } from 'next'
import Form from 'next/form'
import Link from 'next/link'
import { Contact } from '@/components/Contact'
import { Icon } from '@/components/Icon'
import { Locked } from '@/components/Locked'
import { Portrait } from '@/components/Portrait'
import { Reach } from '@/components/Reach'
import { HitRow } from '@/components/Search'
import { Face, Mark } from '@/components/ui'
import { seesAll } from '@/domain/access'
import { partsOf, type Row } from '@/domain/answer'
import { getMe, tooMany } from '@/server/auth'
import { getT } from '@/server/language'
import { answer, exampleHorses } from '@/server/queries/ask'
import { isAdmin, personById, title } from '@/server/queries/ask-more'
import { getHorse } from '@/server/queries/horses'

export const metadata: Metadata = { title: 'Ask the studbook' }
const A_DAY = 200, MARK = { verified: ['yes', 'Verified'], pending: ['wait', 'Not verified'], rejected: ['no', 'Rejected'], held: ['wait', 'Admin is checking'] } as const
/** h: the horse that "uska" means. f: the farm or member it means. p: the question whose list "unmein se" means. n: how many of the list were shown already. */
const to = (q: string, h?: number, p = '', n = 0, f?: number) => `/ask?${new URLSearchParams({ q, ...(h && { h: String(h) }), ...(f && { f: String(f) }), ...(p && { p }), ...(n && { n: String(n) }) })}`

/** A sentence with the names in it as links. A name that comes again in the same answer is a link only once. */
function Told({ say, seen }: { say: string; seen: Set<string> }) {
  return partsOf(say).map((p, i) => { if (!p.to || seen.has(p.to)) return p.text; seen.add(p.to); return <Link key={i} className="named" href={p.to} prefetch={false}>{p.text}</Link> })
}
const to1 = (r: Row) => r.href ?? (r.person ? `/farm/${r.id}` : `/horse/${r.id}`)
/** The question is in the address, so an answer can be shared and the back button works. */
export default async function AskPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams, q = typeof s.q === 'string' ? s.q.trim().slice(0, 200) : '', p = typeof s.p === 'string' ? s.p.trim().slice(0, 300) : '', skip = Math.min(Math.max(Math.trunc(+(s.n ?? 0)) || 0, 0), 100_000), t = await getT(), me = await getMe()
  if (!me || !seesAll(me)) return <div className="w page ask"><h1>{t('Ask the studbook')}</h1><Locked next={to(q, undefined, p)}>{t('Log in to ask the studbook.')}</Locked></div>
  const before = await getHorse(+(s.h ?? 0)), f = /^\d{1,9}$/.test(String(s.f ?? '')) && +s.f! <= 2147483647 ? (await personById(+s.f!, me))[0] : undefined, start = before && !before.hold ? before : null
  const enough = q !== '' && await tooMany('ask:' + me.id, A_DAY, 1440), a = q && !enough ? await answer(q, me, { about: start?.id, who: f?.id, question: p, skip }) : null
  // The whole question so far, so that a list can be narrowed more than once.
  const list = a?.list && !a.about ? `${p} ${q}`.trim().slice(-300) : ''
  const about = a ? a.about : start, who = a ? a.who : f && { id: f.id, name: title(f) }, eg = !about && !who && (!a || a.examples) ? await exampleHorses() : null
  const seen = new Set<string>(), next = about ? a && !a.hinglish ? [...a.facts || a.story ? [] : ['Everything about it?'], 'Its sire?', 'Its dam?', 'Its foals?', 'Its siblings?', 'Its bloodline?', 'Its show records?', 'Contact of its owner?', 'Its previous owners?'] : [...a?.facts || a?.story ? [] : ['Uske baare mein sab'], 'Uska baap?', 'Uski maa?', 'Uske bachche?', 'Uske bhai behen?', 'Uski bloodline?', 'Uske show records?', 'Uske owner ka number?', 'Uske purane malik?'] : who ? a && !a.hinglish ? ['Its horses?', 'Its number?', 'Its address?', 'Horses it listed?', ...isAdmin(me) ? ['Its last login?', 'Its approvals waiting?', 'Reports about it?'] : []] : ['Uske ghode?', 'Uska number?', 'Uska address?', 'Uske pehle ke ghode?', ...isAdmin(me) ? ['Uska last login?', 'Uske pending approvals?', 'Uski reports?'] : []] : eg ? [...isAdmin(me) ? ['Kya kya pending hai?', 'Is hafte ke naye members', '30 din se login nahi kiye members'] : ['Mere ghode', 'Mere approvals'], `${eg.foal} ke baare mein`, `${eg.foal} ka baap kaun hai?`, `Foals of ${eg.sire}`, `${eg.foal} ki bloodline`, `${eg.foal} aur ${eg.sire} ka rishta`, ...eg.state ? [`${eg.state} ke ghode`] : [], 'Stud service wale ghode', 'Bikau ghode', 'Sabse lamba ghoda', 'Show jeetne wale ghode', 'Kaunsi ghodiyan gabhin hain', 'Sabse zyada ghode kis farm ke paas'] : list && a?.rows.length ? (a.hinglish ? ['Unmein se stud service wale', 'Unmein se DNA verified', 'Unmein se sabse lambe'] : ['Among them, available for stud', 'Among them, DNA verified', 'Among them, the tallest']).filter((_, i) => ![/stud|fee|charge/i, /dna/i, /lamb|tall|height/i][i].test(list)) : []
  return <div className="w page ask"><h1>{t('Ask the studbook')}</h1>
    <Form action="/ask" className="searchbar speakable" key={q}><Icon name="ask" /><input name="q" defaultValue={q} required maxLength={200} autoComplete="off" enterKeyHint="search" aria-label={t('Your question')} placeholder="Pune mein kala ghoda" />{about ? <input type="hidden" name="h" value={about.id} /> : null}{who ? <input type="hidden" name="f" value={who.id} /> : null}{list ? <input type="hidden" name="p" value={list} /> : null}<Speak names /><button>{t('Ask')}</button></Form>
    {a || enough ? null : <><p>{t('Find horses by colour, place, age, height or covering charge, or ask about a bloodline.')}</p><p className="hint">{t('Write in English or Hinglish. Answers come only from the records of this studbook.')}</p></>}
    {enough ? <p className="note" role="status">{t('Too many questions today. Please try again tomorrow.')}</p> : null}
    {a ? <section className={a.story ? 'answer story' : 'answer'} role="status" lang={a.hinglish ? 'hi-Latn' : 'en'}>{a.say.map((x, i) => <p key={i} className="say"><Told say={x} seen={seen} /></p>)}
      {a.call ? <div className="row">{a.call.phone ? <Contact phone={a.call.phone} text={`${a.call.name}, Marwari Studbook`} /> : <Reach farm={a.call.farm} text={`${a.call.name}, Marwari Studbook`} />}{a.map ? <a className="ghost" href={a.map} target="_blank" rel="noopener noreferrer nofollow"><Icon name="pin" />Google Maps</a> : null}</div> : null}
      {a.facts ? <table className={a.heads ? 'told both' : 'told'}>{a.heads ? <thead><tr><td />{a.heads.map((x, i) => <th scope="col" key={i}><Told say={x} seen={new Set()} /></th>)}</tr></thead> : null}<tbody>{a.facts.map((x, i) => <tr key={i}><th scope="row">{x.label}</th>{x.values.map((v, j) => <td key={j}><Told say={v} seen={new Set()} /></td>)}</tr>)}</tbody></table> : null}
      {a.rows.length ? <ul>{a.rows.map((h, i) => { const body = <>{h.person ? <Face p={h} /> : <span className="thumb"><Portrait h={h} thumb /></span>}<span><b>{h.name}</b><small>{h.small}</small></span>{h.status ? <Mark look={MARK[h.status][0]}>{MARK[h.status][1]}</Mark> : null}</>; return <li key={i}>{h.link ? <Link href={to1(h)} prefetch={false}>{body}</Link> : <span>{body}</span>}</li> })}</ul> : null}
      {a.choices ? <ul>{a.choices.map(c => <li key={c.h.id}><Link href={to(c.q)} prefetch={false}><HitRow h={c.h} /></Link></li>)}</ul> : null}
      {a.people ? <ul>{a.people.map(c => <li key={c.row.id}><Link href={to(c.q)} prefetch={false}><Face p={c.row} /><span><b>{c.row.name}</b><small>{c.row.small}</small></span></Link></li>)}</ul> : null}
      {a.next ? <p><Link className="btn quiet" href={to(q, a.about?.id ?? start?.id, p, a.next, f?.id)} prefetch={false}>{a.hinglish ? 'Aur dikhaiye' : 'Show more'}</Link></p> : null}
      {a.more ? <p><Link className="btn quiet" href={a.more}>{a.hinglish ? 'Poora dekhiye' : 'See all'}</Link></p> : null}</section> : null}
    {next.length ? <section><h2>{about || who ? t('Ask more about {name}', { name: (about ?? who)!.name }) : t('Try one of these')}</h2><div className="row">{next.map(x => <Link key={x} className="chip" href={to(x, about?.id, list, 0, who?.id)} prefetch={false}>{x}</Link>)}</div></section> : null}</div>
}
