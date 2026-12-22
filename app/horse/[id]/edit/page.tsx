import { Form } from '@/components/Form'
import { Colours } from '@/components/ui'
import { editHorse } from '@/lib/actions'
import { needHorse } from '@/lib/page'
import { today } from '@/lib/rules'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id)
  return <><h1 style={{ margin: '22px 0 14px' }}>Edit {h.name}</h1><Form action={editHorse}><input type="hidden" name="horse" value={h.id} />
    <label>Name<input name="name" required maxLength={40} defaultValue={h.name} /></label><label>Colour<Colours value={h.colour} /></label>
    <div className="two"><label>Date of birth<input name="born" type="date" max={today()} defaultValue={h.born_year_only ? '' : h.born ?? ''} /></label><label>Or only the birth year<input name="year" inputMode="numeric" maxLength={4} defaultValue={h.born_year_only ? h.born?.slice(0, 4) : ''} /></label></div>
    <label>Markings<input name="markings" maxLength={200} defaultValue={h.markings} /></label><label>Microchip, if any<input name="chip" maxLength={30} defaultValue={h.microchip ?? ''} /></label><div><button>Save</button></div></Form></>
}
