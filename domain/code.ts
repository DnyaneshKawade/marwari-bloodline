/** The code that proves an email address. */
export const CODE = { digits: 6, minutes: 10, tries: 5 }
/** Letters sent for one address in an hour, from one internet address in an hour, and by the whole site in a day. Gmail stops at about 500 a day. */
export const LETTERS = { address: 5, from: 40, day: 400 }
/** From one internet address so many accounts open by themselves in a day. Later ones wait for admin, because many phones in India share an address but nobody needs many accounts. */
export const JOINS_A_DAY = 5
/** What somebody typed or pasted as the code, such as "123 456", or '' when it cannot be one. */
export const readCode = (s: string) => { const d = s.replace(/[\s-]/g, ''); return new RegExp(`^\\d{${CODE.digits}}$`).test(d) ? d : '' }
