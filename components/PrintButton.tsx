'use client'
import { Icon } from './Icon'
import { useT } from './Language'
export function PrintButton() {
  const t = useT()
  return <button type="button" onClick={() => window.print()}><Icon name="print" />{t('Print or save as PDF')}</button>
}
