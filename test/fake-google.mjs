// A stand-in for Google in the browser check. It keeps the rules that matter: one use per code, the client's secret, and PKCE.
import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const codes = new Map(), port = process.env.PORT ?? 3999
createServer((q, r) => {
  const url = new URL(q.url, 'http://localhost'), p = url.searchParams
  if (url.pathname === '/auth') {
    const who = JSON.parse(decodeURIComponent(/(?:^|; )as=([^;]+)/.exec(q.headers.cookie ?? '')?.[1] ?? '{}')), code = randomUUID()
    codes.set(code, { who, nonce: p.get('nonce'), challenge: p.get('code_challenge'), back: p.get('redirect_uri') })
    return r.writeHead(302, { Location: `${p.get('redirect_uri')}?${new URLSearchParams({ code, state: p.get('state') })}` }).end()
  }
  let body = ''
  q.on('data', d => { body += d }).on('end', () => {
    const f = new URLSearchParams(body), c = codes.get(f.get('code'))
    codes.delete(f.get('code'))
    const ok = c && f.get('client_secret') === 'test-secret' && f.get('redirect_uri') === c.back && createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') === c.challenge
    if (!ok) return r.writeHead(400).end('{"error":"invalid_grant"}')
    const claims = { iss: 'https://accounts.google.com', aud: f.get('client_id'), exp: Date.now() / 1000 + 600, nonce: c.nonce, email_verified: true, ...c.who }
    r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.x` }))
  })
}).listen(port)
