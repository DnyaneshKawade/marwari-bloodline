import { getT } from '@/server/language'

/** Under each registration form. The pages open in a new tab, so that nothing typed is lost. */
export async function Agree() {
  const t = await getT()
  return <p className="hint">{t('By registering you agree to the terms.')} <a href="/terms" target="_blank">{t('Terms')}</a>, <a href="/privacy" target="_blank">{t('Privacy')}</a></p>
}
