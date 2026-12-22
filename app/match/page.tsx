import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { MatchForm } from '@/components/MatchForm'
import { canSee } from '@/domain/access'
import { inbreeding, inbreedingLevel, percent } from '@/domain/inbreeding'
import { commonAncestors } from '@/domain/pedigree'
import { getMe } from '@/server/auth'
import { familyOf } from '@/server/queries/family'
import { ancestorsOf, getHorse } from '@/server/queries/horses'
import { hitOf } from '@/server/queries/search'

export const metadata: Metadata = { title: 'Check a pairing', description: 'See how closely a stallion and a mare are related before covering.' }
export default async function Match({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams, t = await getT(), [a, b, me] = await Promise.all([getHorse(+(s.sire ?? 0)), getHorse(+(s.dam ?? 0)), getMe()])
  const sire = a?.sex === 'male' && !a.gelding && canSee(me, a) ? a : null, dam = b?.sex === 'female' && canSee(me, b) ? b : null
  let result = null
  if (sire && dam) {
    const [family, up, down] = await Promise.all([familyOf([sire.id, dam.id]), ancestorsOf(sire.id), ancestorsOf(dam.id)]), f = inbreeding(family, sire.id, dam.id)
    const side = (h: typeof sire, letter: string, nodes: typeof up) => [{ path: letter, id: h.id, name: h.name, status: 'verified' }, ...nodes.map(n => ({ path: letter + n.path, id: n.id, name: n.name, status: n.status }))]
    const common = commonAncestors([...side(sire, 's', up), ...side(dam, 'd', down)]), known = (n: typeof up) => n.filter(x => x.path.length <= 3 && x.status !== 'rejected').length
    result = <section className="panel" aria-live="polite"><h2>{t('Foal of {sire} × {dam}', { sire: sire.name, dam: dam.name })}</h2><p className="figure"><b>{percent(f)}</b> {t('inbreeding')}</p><p>{t(inbreedingLevel(f))}</p>
      {common.length ? <><h3>{t('Ancestors on both sides')}</h3><ul className="plainlist">{common.map(c => <li key={c.id}><Link href={`/horse/${c.id}`} prefetch={false}>{c.name}</Link> {c.sire.join(', ')} × {c.dam.join(', ')}</li>)}</ul></> : null}
      <p className="hint">{t('Worked out from recorded parents only. Ancestors known in three generations: {sire} {a} of 14, {dam} {b} of 14. Missing parents can hide a relation.', { sire: sire.name, a: known(up), dam: dam.name, b: known(down) })}</p></section>
  }
  return <div className="w page"><h1>{t('Check a pairing')}</h1><p>{t('See how closely a stallion and a mare are related before covering.')}</p><MatchForm key={`${sire?.id}-${dam?.id}`} sire={sire && hitOf(sire)} dam={dam && hitOf(dam)} />{result}</div>
}
