'use client'
import { useState } from 'react'
import { readVideo } from '@/domain/videos'
import { Icon } from './Icon'
import { useT } from './Language'

/** Nothing is asked of the other site before the tap. Whether a video is still there cannot be seen from outside, so the line below it says what to do. */
function One({ url }: { url: string }) {
  const t = useT(), [on, setOn] = useState(false), v = readVideo(url)
  if (!v) return null
  const face = <><Icon name="play" size={30} /><span><b>{t('Play video')}</b><small>{v.site}</small></span></>
  if (!v.play) return <a className="clip" href={v.url} target="_blank" rel="noopener noreferrer nofollow">{face}</a>
  return on ? <figure className={v.tall ? 'clipbox tall' : 'clipbox'}><iframe src={v.play} title={t('Video on {site}', { site: v.site })} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" />
    <figcaption className="hint">{t('If nothing plays, the video was removed or is private.')} <a href={v.url} target="_blank" rel="noopener noreferrer nofollow">{t('Open it on {site}', { site: v.site })}</a></figcaption></figure>
    : <button type="button" className="clip" onClick={() => setOn(true)}>{face}</button>
}
export function Videos({ urls }: { urls: string[] }) {
  const t = useT()
  return urls.length ? <section className="clips" aria-label={t('Videos')}><h2>{t('Videos')}</h2>{urls.map(u => <One key={u} url={u} />)}<p className="hint">{t('The video opens from Instagram, YouTube or Facebook, and they can see that you watched it.')}</p></section> : null
}
