export const MAX_VIDEOS = 3
export type Site = 'Instagram' | 'YouTube' | 'Facebook'
/** play: the address that shows the video inside our page. Short links of Facebook and Instagram have none and open on their own site. */
export type Video = { site: Site; url: string; play: string | null; tall: boolean }

const ID = '[\\w-]{5,60}'
/** Reads a pasted link. Only public posts and videos of the three sites are accepted, and everything that follows the sharer (igsh, si, fbclid) is left out. */
export function readVideo(pasted: string): Video | null {
  let u: URL
  try { u = new URL(/https?:\/\/\S+/.exec(pasted)?.[0] ?? 'https://' + pasted.trim()) } catch { return null }
  if (u.username || u.port) return null
  const host = u.hostname.toLowerCase().replace(/^(www|m|web|mbasic)\./, ''), path = u.pathname.replace(/\/+$/, ''), is = (re: string) => new RegExp(`^${re}$`).exec(path)
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
    const short = host === 'youtube.com' && is('/shorts/([\\w-]{11})')
    const id = short ? short[1] : host === 'youtu.be' ? is('/([\\w-]{11})')?.[1] : path === '/watch' ? /^[\w-]{11}$/.exec(u.searchParams.get('v') ?? '')?.[0] : is('/(?:live|embed)/([\\w-]{11})')?.[1]
    return id ? { site: 'YouTube', url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, play: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`, tall: !!short } : null
  }
  if (host === 'instagram.com') {
    const post = is(`(?:/[\\w.]{1,30})?/(p|reel|reels|tv)/(${ID})`)
    if (post) { const url = `https://www.instagram.com/${post[1] === 'reels' ? 'reel' : post[1]}/${post[2]}/`; return { site: 'Instagram', url, play: url + 'embed/', tall: true } }
    const share = is(`/share/(?:(?:p|reel)/)?${ID}`)
    return share ? { site: 'Instagram', url: 'https://www.instagram.com' + path + '/', play: null, tall: true } : null
  }
  if (host === 'fb.watch') return is(`/${ID}`) ? { site: 'Facebook', url: 'https://fb.watch' + path + '/', play: null, tall: false } : null
  if (host === 'facebook.com') {
    const reel = is('/reel/(\\d{5,25})'), id = reel?.[1] ?? is('/[\\w.-]{1,80}/videos/(?:[\\w.%-]+/)?(\\d{5,25})')?.[1] ?? (path === '/watch' ? /^\d{5,25}$/.exec(u.searchParams.get('v') ?? '')?.[0] : undefined)
    if (id) { const url = reel ? `https://www.facebook.com/reel/${id}` : `https://www.facebook.com/watch/?v=${id}`; return { site: 'Facebook', url, play: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`, tall: !!reel } }
    return is(`/share/(?:v|r)/${ID}`) ? { site: 'Facebook', url: 'https://www.facebook.com' + path + '/', play: null, tall: false } : null
  }
  return null
}
