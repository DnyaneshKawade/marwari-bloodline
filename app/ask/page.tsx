import type { Metadata } from 'next'
import Form from 'next/form'
import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { Portrait } from '@/components/Portrait'
import { HitRow } from '@/components/Search'
import { Mark } from '@/components/ui'
import { getMe, ip, tooMany } from '@/server/auth'
import { getT } from '@/server/language'
import { answer, exampleHorses } from '@/server/queries/ask'
import { getHorse } from '@/server/queries/horses'

export const metadata: Metadata = { title: 'Ask the studbook' }
const A_DAY = 200, MARK = { verified: ['yes', 'Verified'], pending: ['wait', 'Not verified'], rejected: ['no', 'Rejected'], held: ['wait', 'Admin is checking'] } as const
/** h: the horse that "uska" means. p: the question whose list "unmein se" means. n: how many of the list were shown already. */
const to = (q: string, h?: number, p = '', n = 0) => `/ask?${new URLSearchParams({ q, ...(h && { h: String(h) }), ...(p && { p }), ...(n && { n: String(n) }) })}`

/** The question is in the address, so an answer can be shared and the back button works. */
export default async function AskPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams, q = typeof s.q === 'string' ? s.q.trim().slice(0, 200) : '', p = typeof s.p === 'string' ? s.p.trim().slice(0, 300) : '', skip = Math.min(Math.max(Math.trunc(+(s.n ?? 0)) || 0, 0), 100_000), t = await getT(), [me, before] = await Promise.all([getMe(), getHorse(+(s.h ?? 0))]), start = before && !before.hold ? before : null
  const enough = q !== '' && await tooMany('ask:' + (me?.id ?? await ip()), A_DAY, 1440), a = q && !enough ? await answer(q, start?.id ?? 0, p, skip) : null
  // The whole question so far, so that a list can be narrowed more than once.
  const list = a?.list && !a.about ? `${p} ${q}`.trim().slice(-300) : ''
  const about = a ? a.about : start, eg = !about && (!a || a.examples) ? await exampleHorses() : null
  const next = about ? a && !a.hinglish ? ['Its sire?', 'Its dam?', 'Its foals?', 'Its siblings?', 'Its bloodline?'] : ['Uska baap?', 'Uski maa?', 'Uske bachche?', 'Uske bhai behen?', 'Uski bloodline?'] : eg ? [`${eg.foal} ka baap kaun hai?`, `Foals of ${eg.sire}`, `${eg.foal} ki bloodline`, `${eg.foal} aur ${eg.sire} ka rishta`, ...eg.state ? [`${eg.state} ke ghode`] : [], 'Stud service wale ghode', 'Sabse lamba ghoda'] : list && a?.rows.length ? (a.hinglish ? ['Unmein se stud service wale', 'Unmein se DNA verified', 'Unmein se sabse lambe'] : ['Among them, available for stud', 'Among them, DNA verified', 'Among them, the tallest']).filter((_, i) => ![/stud|fee|charge/i, /dna/i, /lamb|tall|height/i][i].test(list)) : []
  return <div className="w page ask"><h1>{t('Ask the studbook')}</h1>
    <Form action="/ask" className="searchbar" key={q}><Icon name="ask" /><input name="q" defaultValue={q} required maxLength={200} autoComplete="off" enterKeyHint="search" aria-label={t('Your question')} placeholder="Pune mein kala ghoda" />{about ? <input type="hidden" name="h" value={about.id} /> : null}{list ? <input type="hidden" name="p" value={list} /> : null}<button>{t('Ask')}</button></Form>
    {a || enough ? null : <><p>{t('Find horses by colour, place, age, height or covering charge, or ask about a bloodline.')}</p><p className="hint">{t('Write in English or Hinglish. Answers come only from the records of this studbook.')}</p></>}
    {enough ? <p className="note" role="status">{t('Too many questions today. Please try again tomorrow.')}</p> : null}
    {a ? <section className="answer" role="status" lang={a.hinglish ? 'hi-Latn' : 'en'}>{a.say.map(x => <p key={x} className="say">{x}</p>)}
      {a.rows.length ? <ul>{a.rows.map((h, i) => { const body = <><span className="thumb"><Portrait h={h} thumb /></span><span><b>{h.name}</b><small>{h.small}</small></span>{h.status ? <Mark look={MARK[h.status][0]}>{MARK[h.status][1]}</Mark> : null}</>; return <li key={i}>{h.link ? <Link href={`/horse/${h.id}`} prefetch={false}>{body}</Link> : <span>{body}</span>}</li> })}</ul> : null}
      {a.choices ? <ul>{a.choices.map(c => <li key={c.h.id}><Link href={to(c.q)} prefetch={false}><HitRow h={c.h} /></Link></li>)}</ul> : null}
      {a.next ? <p><Link className="btn quiet" href={to(q, a.about?.id ?? start?.id, p, a.next)} prefetch={false}>{a.hinglish ? 'Aur dikhaiye' : 'Show more'}</Link></p> : null}
      {a.more ? <p><Link className="btn quiet" href={a.more}>{a.hinglish ? 'Poora dekhiye' : 'See all'}</Link></p> : null}</section> : null}
    {next.length ? <section><h2>{about ? t('Ask more about {name}', { name: about.name }) : t('Try one of these')}</h2><div className="row">{next.map(x => <Link key={x} className="chip" href={to(x, about?.id, list)} prefetch={false}>{x}</Link>)}</div></section> : null}</div>
}
