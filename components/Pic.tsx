import type { CSSProperties } from 'react'
import { groundOf } from '@/domain/colours'
import { Portrait } from './Portrait'

type H = { name: string; photo: string | null; colour: string }
/** The ground colour of a painted horse, for the picture and for what glows behind it. */
export const ground = (colour: string) => ({ '--g': groundOf(colour) }) as CSSProperties
/** The horse in its frame: a photo fills it, a painted horse stands on a ground that suits its coat. head: only head and neck, as in a round picture. */
export const Pic = ({ h, head, className = '', big, eager }: { h: H; head?: boolean; className?: string; big?: boolean; eager?: boolean }) =>
  <span className={`ph${head ? ' head' : ''} ${className}`} style={ground(h.colour)}><Portrait h={h} big={big} eager={eager} /></span>
