import { COLOURS } from '@/lib/colours'
/** Coat colours as pictures, so they can be chosen without knowing the English word. */
export const Colours = ({ name = 'colour', value = 'bay' }: { name?: string; value?: string }) => <fieldset className="coats"><legend>Colour</legend>{COLOURS.map(({ id, name: n, c }) =>
  <label key={id}><input type="radio" name={name} value={id} defaultChecked={id === value} /><span style={{ background: `linear-gradient(135deg, ${c[0]} 58%, ${c[2]} 58%)` }} />{n}</label>)}</fieldset>
