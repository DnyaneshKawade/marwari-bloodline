import { can } from './rights.ts'
import type { Horse, Me } from './types.ts'

export const publicId = (id: number) => 'MBR-' + String(id).padStart(4, '0')

export const isOwner = (me: Me | null, h: Horse) => !!me && h.owner_id === me.id

/** The owner, or the member who listed it while its owner is not a member. */
export const canEdit = (me: Me | null, h: Horse) => !!me && (me.role === 'admin' || isOwner(me, h) || (!h.owner_member && h.listed_by === me.id))

export const canSee = (me: Me | null, h: Horse) => !h.hold || canEdit(me, h) || h.listed_by === me?.id || can(me, 'hold')

/** Whoever admin has approved sees the whole studbook. Everybody else sees the short pages, or anybody could copy it. */
export const seesAll = (me: Me | null) => me?.status === 'active'
/** Somebody still waiting for admin has their own horses in full. */
export const seesHorse = (me: Me | null, h: Horse) => seesAll(me) || !!me && (h.owner_id === me.id || h.listed_by === me.id)

/** A page of this site to go back to after the login. Any other address leads home. */
export const backTo = (to: unknown) => typeof to === 'string' && to.length <= 400 && /^\/(?![/\\])[^\\\s]*$/.test(to) ? to : '/'
/** What somebody wrote about themselves, without the numbers in it. */
export const withoutNumbers = (s: string) => s.replace(/\+?\p{Nd}(?:[\s().-]{0,3}\p{Nd}){7,}/gu, '…')
/** What another owner has confirmed can only be undone by admin. */
export const mayChangeParent = (me: Me, l: { status: string; approver_id: number | null }) => l.status !== 'verified' || l.approver_id === me.id || me.role === 'admin'
