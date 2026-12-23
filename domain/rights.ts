import type { Me } from './types.ts'

/** The questions that admin answers. A right has the name of its kind of question. */
export const RIGHTS = ['member', 'hold', 'claim', 'show', 'report', 'dna'] as const
export type Right = (typeof RIGHTS)[number]
export const isRight = (s: string): s is Right => (RIGHTS as readonly string[]).includes(s)

/** What admin can give to a member. Everything not named here stays with admin: claims, blocking, passwords, roles, looking as a member. */
export const HELPS = {
  helper: { name: 'Helper', does: 'Approves new members, held horses and show records, and closes reports', rights: ['member', 'hold', 'show', 'report'] },
  dna: { name: 'DNA checker', does: 'Checks DNA reports and nothing else', rights: ['dna'] },
} as const satisfies Record<string, { name: string; does: string; rights: readonly Right[] }>
export type Helps = keyof typeof HELPS
export const isHelps = (s: string): s is Helps => Object.hasOwn(HELPS, s)

/** The one place that says who may answer what. */
export const can = (me: Pick<Me, 'role' | 'status' | 'helps'> | null, right: Right) => !!me && me.status === 'active' && (me.role === 'admin' || !!me.helps && (HELPS[me.helps].rights as readonly Right[]).includes(right))
