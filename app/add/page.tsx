import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { Colours } from '@/components/ui'
import { addHorse } from '@/lib/actions'
import { needMember } from '@/lib/page'
import { today } from '@/lib/rules'

export const metadata: Metadata = { title: 'Add a horse' }
export default async function Add() {
  const me = await needMember()
  if (me.status !== 'active') return <h1 style={{ margin: '22px 0' }}>Add a horse</h1>
  return <><h1 style={{ margin: '22px 0 14px' }}>Add a horse</h1><Form action={addHorse}>
    <label>Whose horse is it?<select name="whose" defaultValue={me.role === 'admin' ? 'other' : ''}><option value="">Mine</option><option value="other">Someone else&apos;s</option></select></label>
    <div className="box two more"><label>Owner&apos;s name<input name="owner" maxLength={60} /></label><label>Village or city<input name="place" maxLength={60} /></label><p className="m">The profile will show this owner, and &quot;Listed by {me.farm || me.name}&quot;.</p></div>
    <label>Name<input name="name" required maxLength={40} /></label>
    <div className="two"><label>Sex<select name="sex"><option value="male">Male</option><option value="female">Female</option></select></label><label>Colour<Colours /></label></div>
    <div className="two"><label>Date of birth<input name="born" type="date" max={today()} /></label><label>Or only the birth year<input name="year" inputMode="numeric" maxLength={4} /></label></div>
    <label>Markings, such as a blaze or white socks<input name="markings" maxLength={200} /></label>
    <label>Microchip, if any<input name="chip" maxLength={30} /></label>
    <Picker name="sire" label="Sire (father)" sex="male" /><label>Covering date, if known<input name="covered" type="date" max={today()} /></label><Picker name="dam" label="Dam (mother)" sex="female" />
    <label>Photo<input name="photo" type="file" accept="image/*" /></label>
    <label>DNA verified?<select name="dna"><option value="">No</option><option value="yes">Yes, I have the report</option></select></label>
    <div className="box more"><label>DNA report, photo or PDF<input name="report" type="file" accept="image/*,application/pdf" /></label><p className="m">It shows as DNA verified after admin checks the report.</p></div>
    <div><button>Add horse</button></div></Form></>
}
