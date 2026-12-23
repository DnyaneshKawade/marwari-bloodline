import 'server-only'
import { googleReady } from './google'
import { mailReady } from './mail'

/** Neither Google nor codes by email are set up, so new members can only register with a password. */
export const onlyPasswords = !googleReady && !mailReady
