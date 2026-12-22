'use client'
import Link from 'next/link'
import { useT } from '@/components/Language'
export default function Failed({ reset }: { error: Error; reset: () => void }) {
  const t = useT()
  return <div className="w page"><h1>{t('This page did not open')}</h1><p>{t('Something went wrong on our side. Nothing you saved is lost.')}</p><div className="row"><button type="button" onClick={reset}>{t('Try again')}</button><Link className="btn quiet" href="/">{t('All horses')}</Link></div></div>
}
