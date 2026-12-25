import type { ReactNode } from 'react'

export type Count = { n: ReactNode; name: string; to?: string }
/** The top of a profile, of a farm or a horse: a round picture with its numbers beside it. */
export const ProfileTop = ({ picture, counts }: { picture: ReactNode; counts: Count[] }) => <header className="protop">{picture}
  <ul>{counts.map(({ n, name, to }) => { const body = <><b>{n}</b><span>{name}</span></>; return <li key={name}>{to ? <a href={to}>{body}</a> : body}</li> })}</ul></header>
