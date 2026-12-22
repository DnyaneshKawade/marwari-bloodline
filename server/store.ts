import 'server-only'
import { AwsClient } from 'aws4fetch'

/** Where photos and reports are kept. Any place that can do these three things will do. */
export type Store = {
  put(key: string, data: Buffer, mime: string): Promise<void>
  get(key: string): Promise<Buffer | null>
  remove(key: string): Promise<void>
}
/** Cloudflare R2, or anything else that speaks the S3 protocol. */
function objectStore(endpoint: string, bucket: string, accessKeyId: string, secretAccessKey: string): Store {
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: 'auto' })
  const send = async (method: string, key: string, init: RequestInit = {}) => {
    const r = await client.fetch(`${endpoint.replace(/\/$/, '')}/${bucket}/${key}`, { method, ...init })
    if (!r.ok && r.status !== 404) throw new Error(`File store answered ${r.status} to ${method}`)
    return r
  }
  return {
    async put(key, data, mime) { if (!(await send('PUT', key, { body: new Uint8Array(data), headers: { 'Content-Type': mime } })).ok) throw new Error('The bucket of the file store was not found') },
    async get(key) { const r = await send('GET', key); return r.ok ? Buffer.from(await r.arrayBuffer()) : null },
    async remove(key) { await send('DELETE', key) },
  }
}
let made: Store | null | undefined
/** null = no store is set up, and files are kept in the database. */
export function store(): Store | null {
  if (made !== undefined) return made
  const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env
  return made = R2_ENDPOINT && R2_BUCKET && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY ? objectStore(R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) : null
}
export const smallKey = (id: string) => id + '.small'
