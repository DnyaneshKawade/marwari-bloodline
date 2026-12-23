import { Form } from './Form'
import type { Fair } from '@/domain/fairs'
import { saveFair } from '@/server/actions/fairs'
import { areas } from '@/server/areas'

/** Only admin sees this, so it is in English. */
export const FairForm = ({ fair }: { fair?: Fair }) => <Form action={saveFair} className="fields panel">{fair ? <input type="hidden" name="id" value={fair.id} /> : null}
  <label>Name of the fair or show<input name="name" required maxLength={80} defaultValue={fair?.name} /></label><label>City or village<input name="place" required maxLength={60} defaultValue={fair?.place} /></label>
  <label>State<select name="state" defaultValue={fair?.state ?? ''}><option value="">Choose</option>{areas({ state: '', district: '', taluka: '' }).states.map(s => <option key={s}>{s}</option>)}</select></label>
  <label>First day<input type="date" name="from" required defaultValue={fair?.from_day} /></label><label>Last day<input type="date" name="to" defaultValue={fair?.to_day} /></label>
  <label>More details, if you like<textarea name="note" rows={3} maxLength={600} defaultValue={fair?.note} /></label><div><button>{fair ? 'Save' : 'Add to the calendar'}</button></div></Form>
