import { getT } from '@/server/language'
import { LocationField } from './LocationField'

/** What every new member tells about themselves, however they log in. */
export const MemberFields = async ({ name = '' }: { name?: string }) => { const t = await getT(); return <>
  <label>{t('Your name')}<input name="name" autoComplete="name" required maxLength={60} defaultValue={name} /></label><label>{t('Stud farm name, if any')}<input name="farm" autoComplete="organization" maxLength={60} /></label><LocationField />
  <label>{t('Mobile number')}<input name="phone" type="tel" autoComplete="tel" required /></label><label className="tick"><input type="checkbox" name="show" value="yes" />{t('Show this number on my page, so people can call me about my horses')}</label><p className="hint">{t('If you leave this empty, only admin can see your number. You can change it later.')}</p></> }
