import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readVideo } from '../domain/videos.ts'
const url = (s: string) => readVideo(s)?.url ?? null

test('links as the apps copy them are understood, without what follows the sharer', () => {
  for (const [from, to] of [
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'], ['https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=5s', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    ['youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ'], ['https://www.instagram.com/reel/C1a2b3-_x/?igsh=xyz', 'https://www.instagram.com/reel/C1a2b3-_x/'],
    ['See this https://www.instagram.com/some.farm/p/C1a2b3/', 'https://www.instagram.com/p/C1a2b3/'], ['https://www.facebook.com/reel/123456789012', 'https://www.facebook.com/reel/123456789012'],
    ['https://web.facebook.com/somefarm/videos/123456789012/', 'https://www.facebook.com/watch/?v=123456789012'], ['https://www.facebook.com/share/r/1AbCdEfG/', 'https://www.facebook.com/share/r/1AbCdEfG/'], ['https://fb.watch/abcDEF12/', 'https://fb.watch/abcDEF12/'],
  ]) assert.equal(url(from), to, from)
})
test('a kept link reads the same again', () => { for (const s of ['https://youtu.be/dQw4w9WgXcQ', 'https://instagram.com/tv/C1a2b3', 'https://facebook.com/watch/?v=1234567', 'https://fb.watch/abcDEF12']) assert.deepEqual(readVideo(url(s)!), readVideo(s)) })
test('other sites, tricks, profiles and scripts are refused', () => {
  for (const s of ['', 'hello', 'https://example.com/reel/C1a2b3', 'https://instagram.com.evil.com/reel/C1a2b3', 'https://evil.com/?https://youtu.be/dQw4w9WgXcQ', 'javascript:alert(1)', 'https://user@youtu.be/dQw4w9WgXcQ', 'https://www.instagram.com/somefarm/', 'https://www.facebook.com/somefarm', 'https://www.youtube.com/@farm', 'https://youtu.be/"onload=x', 'https://www.facebook.com/l.php?u=https://evil.com']) assert.equal(readVideo(s), null, s)
})
test('short links open on their own site', () => { assert.equal(readVideo('https://fb.watch/abcDEF12/')!.play, null); assert.ok(readVideo('https://youtu.be/dQw4w9WgXcQ')!.play!.startsWith('https://www.youtube-nocookie.com/embed/')) })
