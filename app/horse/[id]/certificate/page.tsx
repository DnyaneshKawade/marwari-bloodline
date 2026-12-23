import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icon, Logo } from '@/components/Icon'
import { Portrait } from '@/components/Portrait'
import { PrintButton } from '@/components/PrintButton'
import { DNA, Mark, OWNER_SAYS, showBorn, showDate } from '@/components/ui'
import { publicId } from '@/domain/access'
import { called, kind, today } from '@/domain/breeding'
import { cm } from '@/domain/height'
import { colourIn } from '@/domain/language'
import { ancestorName } from '@/domain/relation'
import { getT } from '@/server/language'
import { qrPath } from '@/server/qr'
import { ancestorsOf, breederOfHorse, getHorse } from '@/server/queries/horses'
import { siteUrl } from '@/server/site'

const MOST = 4
/** Every place in so many generations, the sire's side first: s, ss, sss, ssss, sssd, ... */
function places(gens: number) {
  const all: { path: string; row: number; span: number }[] = [], half = 2 ** (gens - 1)
  const add = (path: string, row: number, span: number) => { all.push({ path, row, span }); if (path.length < gens) { add(path + 's', row, span / 2); add(path + 'd', row + span / 2, span / 2) } }
  add('s', 1, half); add('d', half + 1, half)
  return all
}

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id)
  return { title: h && !h.hold ? `${called(h)} ${publicId(h.id)}, pedigree` : 'Pedigree', robots: { index: false } }
}

/** One A4 page. It is laid out in shares of its own width, so a phone shows exactly what the printer prints. */
export default async function Certificate({ params }: P) {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) notFound()
  const [t, nodes, breeder] = await Promise.all([getT(), ancestorsOf(h.id, MOST), breederOfHorse(h.id)])
  const by = new Map(nodes.map(n => [n.path, n])), gens = Math.max(2, ...nodes.map(n => n.path.length)), url = `${siteUrl}/horse/${h.id}`, qr = qrPath(url)
  // As on the profile: nothing is shown behind a horse that was rejected as a parent or is not public yet.
  const open = (path: string) => { for (let i = 1; i < path.length; i++) { const n = by.get(path.slice(0, i)); if (!n || n.held || n.status === 'rejected') return false } return by.get(path)?.status !== 'rejected' }
  const facts: [string, string | null][] = [[t('Type'), t(kind(h))], [t('Colour'), colourIn(t, h.colour, h.colour_name)], [t('Birth date'), h.born ? showBorn(h, t) : t('Not known')], [t('Height'), h.height ? t('{n} inches ({cm} cm)', { n: h.height, cm: cm(h.height) }) : null],
    [t('Markings'), h.markings || null], [t('Breeder'), breeder ? breeder.farm || breeder.name : t('Not known')], [t('Owner'), h.owner_farm || h.owner_name || t('Not known')]]
  const parent = (role: 'sire' | 'dam') => { const status = h[`${role}_status`]; return status ? <Mark look={status === 'verified' ? 'yes' : status === 'rejected' ? 'no' : 'wait'}>{t(OWNER_SAYS[role][status])}</Mark> : null }
  return <div className="w certpage">
    <div className="certbar"><Link className="ghost" href={`/horse/${h.id}`}><Icon name="back" />{called(h, t)}</Link><PrintButton /><p className="hint">{t('To keep it on your phone, choose "Save as PDF" as the printer.')}</p></div>
    <div className="certbox"><article className="cert" aria-label={t('Pedigree certificate')}>
      <div className="certtop"><Logo /><b className="logo">Marwari Studbook</b><span>{t('Pedigree certificate')}</span></div>
      <section className="certhorse"><div className="certpic"><Portrait h={h} big eager /></div>
        <div><p className="certcode">{publicId(h.id)}</p><h1>{called(h, t)}</h1><dl>{facts.map(([k, v]) => v ? <div key={k}><dt>{k}</dt><dd>{v}</dd></div> : null)}</dl></div></section>
      <section className="certmarks" aria-label={t('What is verified')}>{parent('sire')}{parent('dam')}<Mark look={DNA[h.dna][0]}>{t(DNA[h.dna][1])}</Mark></section>
      <ul className="certtree" aria-label={t('Bloodline')} style={{ gridTemplate: `repeat(${2 ** gens}, minmax(0, 1fr)) / repeat(${gens}, minmax(0, 1fr))`, maxHeight: `${2 ** gens * 7}cqw` }}>{places(gens).map(({ path, row, span }) => {
        const n = open(path) ? by.get(path) : undefined, sure = n?.status === 'verified'
        return <li key={path} className={`${path.at(-1)} g${path.length}`} style={{ gridColumn: path.length, gridRow: `${row} / span ${span}` }}>{path.length < MOST ? <small>{ancestorName(t, path)}</small> : null}
          {n ? <><b>{called(n, t)}</b><small className={sure ? 'sure' : 'unsure'}><Icon name={sure ? 'check' : 'dash'} size={12} />{t(n.held ? 'Admin is checking' : sure ? 'Verified' : 'Not verified')}{n.year ? <span>{n.year}</span> : null}</small></> : <i>{t('Not recorded')}</i>}</li>
      })}</ul>
      <div className="certfoot"><svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label="QR" shapeRendering="crispEdges"><path d={`M0 0h${qr.size}v${qr.size}h-${qr.size}z`} fill="#fff" /><path d={qr.path} fill="#2a0509" /></svg>
        <div><b>{t('Scan for the current record')}</b><span>{url.replace(/^https?:\/\//, '')}</span><p>{t('Records are added by members. Check the verified marks, and see the papers before you buy.')}</p></div><p className="certdate">{t('Printed on {date}', { date: showDate(today()) })}</p></div>
    </article></div></div>
}
