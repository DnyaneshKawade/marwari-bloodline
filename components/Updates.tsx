import type { ReactNode } from 'react'
import { Confirm } from './Confirm'
import { Form } from './Form'
import { Icon } from './Icon'
import { LongText } from './LongText'
import { PhotoField } from './PhotoField'
import { showDate } from './ui'
import { addPost, removePost } from '@/server/actions/posts'
import { getT } from '@/server/language'
import type { Post } from '@/server/queries/posts'

type Entry = { at: Date; key: string; body: ReactNode }
/** What the owner wrote, with what the studbook itself noted in between, the newest first. noted: drawn by the page, as in its list of changes. */
export async function Updates({ horse, name, posts, noted, edit, room }: { horse: number; name: string; posts: Post[]; noted: Entry[]; edit: boolean; /** Another photo still fits. */ room: boolean }) {
  const t = await getT(), id = <input type="hidden" name="horse" value={horse} />
  const all = [...posts.map(p => ({ at: p.at, key: 'p' + p.id, body: <li key={'p' + p.id} className="post"><p>{p.text}</p>{p.photo ? <a href={`/file/${p.photo}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/file/${p.photo}?small`} alt={name} loading="lazy" decoding="async" /></a> : null}<span>{showDate(p.on)}</span>
    {edit ? <Confirm action={removePost} className="link" ask={t('Remove this update?')}>{id}<input type="hidden" name="post" value={p.id} /></Confirm> : null}</li> })), ...noted].sort((a, b) => +b.at - +a.at)
  return <section><h2>{t('Updates')}</h2>
    {edit ? <details key={posts.length} className="report"><summary className="btn quiet"><Icon name="plus" />{t('Write an update')}</summary><Form action={addPost} className="fields panel">{id}<LongText name="text" label={t('What is new?')} max={300} placeholder={t('Training, a new height, a visit to a fair')} />
      {room ? <><PhotoField name="photo" label={t('Add a photo, if you like')} /><p className="hint">{t('It also joins the photos of the horse.')}</p></> : <p className="hint">{t('A horse can have 5 photos. Remove one first.')}</p>}<div><button>{t('Add update')}</button></div></Form></details> : null}
    {posts.length ? <ol className="line posts">{all.map(x => x.body)}</ol> : null}</section>
}
