'use server'
import { cookies } from 'next/headers'
import { isLanguage } from '../../domain/language'
import { getMe, sessionHash } from '../auth'
import { db } from '../db'

export async function setLanguage(language: string) {
  if (!isLanguage(language)) return
  ;(await cookies()).set('language', language, { path: '/', maxAge: 31536000, sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' })
  // Notifications on this phone follow the language of the site.
  const me = await getMe()
  if (me && !me.look) await db()`update push_devices set language = ${language} where session_hash = ${await sessionHash()}`
}
