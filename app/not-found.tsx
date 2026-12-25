import { getT } from '@/server/language'
import Link from 'next/link'
import { Logo } from '@/components/Icon'
export default async function NotFound() {
  const t = await getT()
  return <div className="w page"><div className="blank"><Logo size={104} /><h1>{t('Not found')}</h1><p>{t('This page does not exist or you cannot open it.')}</p><Link className="btn" href="/">{t('Find a horse')}</Link></div></div>
}
