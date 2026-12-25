import { Rows, Wall } from './ui'
import { NO_FILTERS, filterUrl, type Filters } from '@/domain/search'
import { rupees } from '@/domain/stud'
import type { Horse } from '@/domain/types'
import { getT } from '@/server/language'

/** One part of the list of horses: a wall of pictures when nothing is chosen, else lines with what was asked for. */
export async function Found({ rows, f }: { rows: Horse[]; f: Filters }) {
  const t = await getT()
  if (filterUrl(f) === filterUrl(NO_FILTERS)) return <Wall rows={rows} />
  return <Rows rows={rows} mark={f.sale ? h => <span className="by">{h.sale_price ? rupees(h.sale_price) : t('Ask the owner')}</span> : f.stud || f.fee ? h => <span className="by">{h.stud_fee ? t('{fee} covering', { fee: rupees(h.stud_fee) }) : t('Ask for the charge')}</span> : undefined} />
}
