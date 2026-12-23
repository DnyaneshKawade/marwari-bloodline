import 'server-only'
import { createTransport } from 'nodemailer'
import { mailProblem } from './setup'

const { MAIL_USER = '', MAIL_PASSWORD = '', MAIL_TEST_URL } = process.env
/** Why no letters can be sent; null when they can. Only admin is told. */
export const mailOff = MAIL_TEST_URL ? null : mailProblem(process.env)
export const mailReady = !mailOff

const user = MAIL_USER.trim(), safe = { connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12_000 }
/** Sends one letter through the Gmail account of the site and waits until Gmail has taken it. */
export async function sendMail(to: string, subject: string, text: string) {
  const post = MAIL_TEST_URL ? createTransport({ ...safe, host: new URL(MAIL_TEST_URL).hostname, port: +new URL(MAIL_TEST_URL).port, ignoreTLS: true })
    // Google shows the password in groups of four.
    : createTransport({ ...safe, host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass: MAIL_PASSWORD.replace(/\s/g, '') } })
  try { await post.sendMail({ from: { name: 'Marwari Studbook', address: user || 'studbook@example.com' }, to: { name: '', address: to }, subject, text }) } finally { post.close() }
}
