'use server'
import { cookies } from 'next/headers'
import { isLanguage } from '../../domain/language'

export async function setLanguage(language: string) {
  if (isLanguage(language)) (await cookies()).set('language', language, { path: '/', maxAge: 31536000, sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' })
}
