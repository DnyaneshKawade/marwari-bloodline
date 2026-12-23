import { can } from './rights.ts'
import type { Horse, Me } from './types.ts'

export const publicId = (id: number) => 'MBR-' + String(id).padStart(4, '0')

export const isOwner = (me: Me | null, h: Horse) => !!me && h.owner_id === me.id

/** The owner, or the member who listed it while its owner is not a member. */
export const canEdit = (me: Me | null, h: Horse) => !!me && (me.role === 'admin' || isOwner(me, h) || (!h.owner_member && h.listed_by === me.id))

export const canSee = (me: Me | null, h: Horse) => !h.hold || canEdit(me, h) || h.listed_by === me?.id || can(me, 'hold')
