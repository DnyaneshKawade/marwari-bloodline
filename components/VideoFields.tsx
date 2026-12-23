import { Confirm } from './Confirm'
import { Form } from './Form'
import { MAX_VIDEOS, readVideo } from '@/domain/videos'
import { addVideo, removeVideo } from '@/server/actions/videos'
import { getT } from '@/server/language'
import type { Kept } from '@/server/queries/videos'

/** The links a member has added, and a box for one more. horse is left out for the farm. */
export async function VideoFields({ videos, horse }: { videos: Kept[]; horse?: number }) {
  const t = await getT(), of = horse === undefined ? null : <input type="hidden" name="horse" value={horse} />
  return <section id="videos" className="fields"><h2>{t('Videos')} <small className="hint">{videos.length} / {MAX_VIDEOS}</small></h2>
    {videos.map(v => <div key={v.id} className="cliprow"><a href={v.url} target="_blank" rel="noopener noreferrer nofollow">{readVideo(v.url)?.site}<small>{v.url.replace(/^https:\/\/(www\.)?/, '')}</small></a><Confirm action={removeVideo} ask={t('Remove this video?')}>{of}<input type="hidden" name="video" value={v.id} /></Confirm></div>)}
    {videos.length < MAX_VIDEOS ? <Form key={videos.length} action={addVideo} className="fields">{of}<label>{t('Link of a video on Instagram, YouTube or Facebook')}<input name="link" inputMode="url" maxLength={600} required placeholder="https://www.instagram.com/reel/..." /></label><p className="hint">{t('In the app, open the video, press Share and copy the link. The video has to be public.')}</p><div><button className="quiet">{t('Add video')}</button></div></Form> : null}</section>
}
