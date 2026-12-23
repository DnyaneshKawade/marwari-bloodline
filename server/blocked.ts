import { later } from '../domain/language'

/** What a blocked member is told, with the reason when admin wrote one. */
export const blockedSay = (reason: string): [string, { reason: string }?] => reason
  ? [later('This account is blocked. Reason: {reason}. Please contact admin.'), { reason }] : [later('This account is blocked. Please contact admin.')]
