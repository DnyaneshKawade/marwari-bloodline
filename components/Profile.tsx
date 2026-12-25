import type { ReactNode } from 'react'

export type Count = { n: ReactNode; name: string; to?: string }
/** The top of a profile. A farm has a round picture with its numbers beside it. A horse has its picture across the page, with its name on it (over) and the numbers below. */
export const ProfileTop = ({ picture, counts, over }: { picture: ReactNode; counts: Count[]; over?: ReactNode }) => <header className={over ? 'protop stage' : 'protop'}>{over ? <div className="stagepic">{picture}{over}</div> : picture}
  <ul>{counts.map(({ n, name, to }) => { const body = <><b>{n}</b><span>{name}</span></>; return <li key={name}>{to ? <a href={to}>{body}</a> : body}</li> })}</ul></header>
