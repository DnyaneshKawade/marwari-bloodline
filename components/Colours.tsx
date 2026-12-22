import { COLOURS, coatUrl } from '@/domain/colours'

/** Coat colours shown on the model horse, so they can be chosen by eye. */
export const Colours = ({ value, typed = '' }: { value?: string; typed?: string }) => <><fieldset className="coats"><legend>Colour</legend>{COLOURS.map(c =>
  // eslint-disable-next-line @next/next/no-img-element
  <label key={c.id}><input type="radio" name="colour" value={c.id} defaultChecked={c.id === value} required /><img src={coatUrl(c.id, '-s')} alt="" width={320} height={314} decoding="async" /><b>{c.name}</b>{c.en ? <small>{c.en}</small> : null}</label>)}</fieldset>
  <label className="typed">Which colour?<input name="colour_name" maxLength={30} defaultValue={typed} autoComplete="off" /></label></>
