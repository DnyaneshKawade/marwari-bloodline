import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { addParent } from '@/lib/actions'
import { needHorse } from '@/lib/page'
import { today } from '@/lib/rules'

export default async function Parent({ params }: { params: Promise<{ id: string; role: string }> }) {
  const { id, role } = await params, { h } = await needHorse(id)
  if (role !== 'sire' && role !== 'dam') notFound()
  return <><h1 style={{ margin: '22px 0 14px' }}>Add {role} of {h.name}</h1><Form action={addParent}><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="role" value={role} />
    <Picker name="parent" label={role === 'sire' ? 'Sire (father)' : 'Dam (mother)'} sex={role === 'sire' ? 'male' : 'female'} />
    {role === 'sire' ? <label>Covering date, if known<input name="covered" type="date" max={today()} /></label> : null}<div><button>Save {role}</button></div></Form></>
}
