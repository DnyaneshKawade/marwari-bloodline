import 'server-only'
import { db } from '../db'

/** Who answers complaints. There is always exactly one. */
export const complaintsContact = async () => (await db()<{ name: string; email: string }[]>`select name, email from complaints_contact`)[0]
