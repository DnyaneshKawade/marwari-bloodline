import Link from 'next/link'
import { Portrait } from './Portrait'
import { coatUrl } from '@/domain/colours'
import { called } from '@/domain/breeding'
import type { Glance } from '@/domain/types'
import { getT } from '@/server/language'

/** A few horses for somebody who is not logged in. login: a tap asks for the login instead of opening the short page. */
export async function Teaser({ rows, login }: { rows: Glance[]; login?: string }) {
  const t = await getT()
  return <div className="tiles teaser">{rows.map((h, i) => {
    const body = <><Portrait h={h} eager={!login && i < 4} /><span><b>{called(h, t)}</b></span></>
    return login ? <a key={i} className="tile" href={login} data-login>{body}</a> : <Link key={h.id} className="tile" href={`/horse/${h.id}`} prefetch={false}>{body}</Link>
  })}</div>
}

/** What comes next, out of focus. It is always the same painted horse, because anybody can take a blur off a real photo. A tap asks for the login. */
export const Blurred = ({ n = 4 }: { n?: number }) => <div className="tiles blurred" aria-hidden="true" data-login>{Array.from({ length: n }, (_, i) =>
  // eslint-disable-next-line @next/next/no-img-element
  <span key={i} className="tile"><img className="model sand" src={coatUrl('other', '-s')} alt="" loading="lazy" decoding="async" /></span>)}</div>

/** The closed tabs of a horse. They are the same for every horse, so they say nothing about this one. */
export async function ClosedTabs() {
  const t = await getT()
  return <><div className="jump closedtabs">{['Bloodline', 'Results', 'Shows', 'Owner'].map(x => <button key={x} type="button" data-login>{t(x)}</button>)}</div><Blurred /></>
}
