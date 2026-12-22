import { PlaceField } from './PlaceField'

/** What every new member tells about themselves, however they log in. */
export const MemberFields = ({ name = '' }: { name?: string }) => <>
  <label>Your name<input name="name" autoComplete="name" required maxLength={60} defaultValue={name} /></label><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} /></label><PlaceField required />
  <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required /></label><label className="tick"><input type="checkbox" name="show" value="yes" />Show this number on my page, so people can call me about my horses</label><p className="hint">If you leave this empty, only admin can see your number. You can change it later.</p></>
