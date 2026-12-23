'use client'
import type { ReactNode } from 'react'
import { SIDES, type Side } from '@/domain/photos'
import type { State } from '@/server/form'
import { Form } from './Form'
import { useT } from './Language'

/** Which side a photo shows. The choice is saved at once. children: the hidden fields of the form. */
export function SideChoice({ now, action, children }: { now: Side | null; action: (s: State, f: FormData) => Promise<State>; children: ReactNode }) {
  const t = useT()
  return <Form action={action}>{children}<select name="side" aria-label={t('Which side does it show?')} defaultValue={now ?? ''} onChange={e => e.target.form?.requestSubmit()}><option value="">{t('Which side does it show?')}</option>{Object.entries(SIDES).map(([k, name]) => <option key={k} value={k}>{t(name)}</option>)}</select></Form>
}
