import { getT } from '@/server/language'
import { Icon } from './Icon'

/** Call and WhatsApp buttons, for a number that its owner chose to show. */
export const Contact = async ({ phone, text }: { phone: string; text: string }) => { const t = await getT(); return <>
  <a className="btn" href={`tel:+91${phone}`}><Icon name="phone" />{t('Call')}</a>
  <a className="ghost" href={`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />WhatsApp</a></> }
