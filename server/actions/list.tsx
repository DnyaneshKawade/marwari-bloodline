'use server'
import type { Part } from '../../components/Endless'
import { Enough } from '../../components/Enough'
import { Found } from '../../components/Found'
import { seesAll } from '../../domain/access'
import { NO_FILTERS, filterUrl, pageOf, readFilters } from '../../domain/search'
import { getMe } from '../auth'
import { mayOpen } from '../limits'
import { wallFor } from '../queries/ranked'
import { searchHorses } from '../queries/search'

/** The next part of the list of horses. Each part counts towards the daily limit, as a page of its own does. */
export async function moreHorses(address: string): Promise<Part> {
  const s = new URLSearchParams(String(address).slice(0, 2000).split('?')[1]), f = readFilters(k => s.getAll(k)), page = pageOf(s.get('page')), here = filterUrl(f, page)
  const me = await getMe()
  if (!me || !seesAll(me) || !await mayOpen('list', here.slice(0, 300))) return { rows: <Enough next={here} />, next: null, stopped: true }
  const wall = filterUrl(f) === filterUrl(NO_FILTERS) ? await wallFor(me.id, !!me.look) : null, { rows, more } = await searchHorses(f, page, wall?.chosen, wall?.without)
  return { rows: <Found rows={rows} f={f} />, next: more && page < 500 ? filterUrl(f, page + 1) : null }
}
