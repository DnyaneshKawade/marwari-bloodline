import Link from 'next/link'
import { FollowButton, FollowProblem, FollowState } from './Follow'
import { Face, FarmTick } from './ui'
import { getT } from '@/server/language'
import type { FarmToFollow } from '@/server/queries/news'

/** Farms with a button to follow each. */
export async function ToFollow({ farms }: { farms: FarmToFollow[] }) {
  const t = await getT()
  return <ul className="tofollow">{farms.map(f => <li key={f.id}><FollowState farm={f.id} on={false} count={0}><Link className="newsfarm" href={`/farm/${f.id}`} prefetch={false}><Face p={f} /><span><b>{f.name}{f.checked ? <FarmTick /> : null}</b><small>{t(f.n === 1 ? '{n} horse' : '{n} horses', { n: f.n })}</small></span></Link><FollowButton /><FollowProblem /></FollowState></li>)}</ul>
}
