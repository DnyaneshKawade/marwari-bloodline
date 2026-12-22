import { Icon } from './Icon'

/** Call and WhatsApp buttons, for a number that its owner chose to show. */
export const Contact = ({ phone, text }: { phone: string; text: string }) => <>
  <a className="btn" href={`tel:+91${phone}`}><Icon name="phone" />Call</a>
  <a className="ghost" href={`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />WhatsApp</a></>
