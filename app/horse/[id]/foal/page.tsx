import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { setInFoal } from '@/lib/actions'
import { needHorse } from '@/lib/page'
import { PREGNANCY, today } from '@/lib/rules'

export default async function InFoal({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id)
  return <div className="w page"><h1>{h.name} is in foal</h1><Form action={setInFoal} className="fields"><input type="hidden" name="horse" value={h.id} /><Picker name="stallion" label="In foal to" sex="male" />
    <label>Covering date<input name="covered" type="date" required max={today()} /></label><p className="hint">The due date is worked out as {PREGNANCY.usual} days after covering.</p><div><button>Send to stallion owner</button></div></Form></div>
}
