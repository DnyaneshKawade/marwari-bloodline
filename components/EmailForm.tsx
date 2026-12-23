import { Form } from './Form'
import { sendCode } from '@/server/actions/accounts'
import { getT } from '@/server/language'

/** Asks for an email address and sends a code there. add: for the account that is logged in. */
export async function EmailForm({ next = '/', start = '', add }: { next?: string; start?: string; add?: boolean }) {
  const t = await getT()
  return <Form action={sendCode} className="fields"><input type="hidden" name="next" value={next} />{add ? <input type="hidden" name="add" value="yes" /> : null}
    <label>{t('Your email')}<input name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={120} defaultValue={start} placeholder="name@gmail.com" required /></label><div><button>{t('Send me a code')}</button></div></Form>
}
