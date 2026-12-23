/** One key for bachche, bacche and bachhe, or maa and ma. */
export const key = (w: string) => w.replace(/(?:c+h+)+/g, 'ch').replace(/(.)\1+/g, '$1')
export const set = (s: string) => new Set(s.split(' ').map(key))
