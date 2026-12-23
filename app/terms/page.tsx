import type { Metadata } from 'next'
import Link from 'next/link'
import { TERMS, isDummy } from '@/domain/terms'
import { getWords } from '@/server/language'
import { complaintsContact } from '@/server/queries/contact'

export const metadata: Metadata = { title: 'Terms' }
/** In Hindi and English. Those who chose another language get English, and one press opens the other text. */
export default async function Terms({ searchParams }: { searchParams: Promise<{ in?: string | string[] }> }) {
  const [asked, { language }, who] = await Promise.all([searchParams, getWords(), complaintsContact()])
  const now = asked.in === 'hi' || asked.in === 'en' ? asked.in : language === 'hi' ? 'hi' : 'en', other = now === 'hi' ? 'en' : 'hi', { title, changed, intro, rules, contact, ...x } = TERMS[now]
  return <div className="w page prose" lang={now}><h1>{title}</h1><p className="hint">{changed}. <Link href={`/terms?in=${other}`} lang={other} replace>{x.other}</Link></p><p>{intro}</p>
    {rules.map(r => <section key={r.head}><h2>{r.head}</h2><ul className="points">{r.lines.map(l => <li key={l}>{l}</li>)}</ul></section>)}
    <section id="complaints"><h2>{contact.head}</h2><p><b>{who.name}</b><br /><a href={`mailto:${who.email}`}>{who.email}</a></p>{isDummy(who.email) ? <p className="note">{contact.dummy}</p> : null}<ul className="points" style={{ marginTop: 14 }}>{contact.lines.map(l => <li key={l}>{l}</li>)}</ul></section></div>
}
