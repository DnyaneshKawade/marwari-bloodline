import type { Metadata } from 'next'
import { Colours } from '@/components/Colours'
import { Form } from '@/components/Form'
import { LocationField } from '@/components/LocationField'
import { PhotoField } from '@/components/PhotoField'
import { Picker } from '@/components/Picker'
import { Steps } from '@/components/Steps'
import { today } from '@/domain/breeding'
import { addHorse } from '@/server/actions/horses'
import { needMember } from '@/server/page'

export const metadata: Metadata = { title: 'Add a horse' }
const Pick = ({ name, legend, options }: { name: string; legend: string; options: [string, string][] }) => <fieldset className="seg"><legend>{legend}</legend>{options.map(([v, n], i) => <label key={v}><input type="radio" name={name} value={v} defaultChecked={!i} />{n}</label>)}</fieldset>
export default async function Add() {
  const me = await needMember(), admin = me.role === 'admin'
  if (me.status !== 'active') return <div className="w page"><h1>Add a horse</h1></div>
  const whose: [string, string][] = [['mine', 'Mine'], ['other', "Someone else's"]]
  return <div className="w page"><h1>Add a horse</h1><Form action={addHorse} className="fields"><Steps names={['Horse', 'Parents', 'Photo and proof']} done="Add horse">
    <div className="step"><Pick name="whose" legend="Whose horse is it?" options={admin ? [whose[1], whose[0]] : whose} />
      <div className="panel fields more"><label>Owner&apos;s name<input name="owner" maxLength={60} /></label><LocationField optional legend="Where the owner is, if you know" /><p className="hint">The profile will show this owner, and &quot;Listed by {me.farm || me.name}&quot;.</p></div>
      <label>Name<input name="name" required maxLength={40} autoComplete="off" /></label>
      <Pick name="sex" legend="Which is it?" options={[['male', 'Stallion or colt'], ['female', 'Mare or filly'], ['gelding', 'Gelding']]} /><p className="hint">The birth date decides: under four years it is shown as a colt or a filly.</p><Colours />
      <label>Date of birth<input name="born" type="date" max={today()} /></label><label>Or only the birth year<input name="year" inputMode="numeric" maxLength={4} placeholder="2015" /></label></div>
    <div className="step"><p className="hint">You can skip this and add the parents later.</p><Picker name="sire" label="Sire (father)" sex="male" /><label>Covering date, if known<input name="covered" type="date" max={today()} /></label><Picker name="dam" label="Dam (mother)" sex="female" /></div>
    <div className="step"><PhotoField name="photo" label="Add a photo of the horse" /><label>Markings, such as a blaze or white socks<input name="markings" maxLength={200} /></label><label>Microchip, if any<input name="chip" maxLength={30} inputMode="numeric" /></label>
      <Pick name="dna" legend="DNA verified?" options={[['', 'No'], ['yes', 'Yes, I have the report']]} /><div className="panel fields more"><label>DNA report, photo or PDF<input name="report" type="file" accept="image/*,application/pdf" /></label><p className="hint">It shows as DNA verified after admin checks the report.</p></div></div>
  </Steps></Form></div>
}
