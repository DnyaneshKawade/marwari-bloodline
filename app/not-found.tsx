import { getT } from '@/server/language'
import Link from 'next/link'
export default async function NotFound() {
  const t = await getT()
  return <div className="w page"><h1>{t('Not found')}</h1><p>{t('This page does not exist or you cannot open it.')} <Link href="/">{t('Find a horse')}</Link></p></div>
}
