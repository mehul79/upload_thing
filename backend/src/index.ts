import { AwsClient } from 'aws4fetch'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { timingSafeEqual } from 'hono/utils/buffer'
import { parseExpiry } from './expiry.ts'

const MAX_BYTES = 64 * 1024 * 1024
const PUBLIC_COLUMNS = 'id, name, size, created_at, expires_at'
const LIVE = '(expires_at IS NULL OR expires_at > ?)'

function b2(env: Env, key: string, init?: RequestInit, versionId?: string) {
  const client = new AwsClient({
    accessKeyId: env.B2_KEY_ID,
    secretAccessKey: env.B2_APP_KEY,
    service: 's3',
    retries: 0, // upload bodies are streams and cannot be replayed
  })
  const url = new URL(`${env.B2_ENDPOINT}/${env.B2_BUCKET}/${key}`)
  if (versionId) url.searchParams.set('versionId', versionId)
  return client.fetch(url.href, init)
}

// Without a versionId B2 only hides the file and keeps storing it.
async function deleteObject(env: Env, id: string, versionId: string) {
  const res = await b2(env, id, { method: 'DELETE' }, versionId)
  if (!res.ok && res.status !== 404) {
    throw new Error(`B2 delete failed: ${res.status} ${await res.text()}`)
  }
}

const app = new Hono<{ Bindings: Env }>()

// Any origin is fine: there are no cookies, every request must carry the password.
app.use(cors({ origin: '*', allowHeaders: ['X-Password', 'Content-Type'], maxAge: 86400 }))

app.use(async (c, next) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'local'
  const { success } = await c.env.LIMITER.limit({ key: ip })
  if (!success) return c.json({ error: 'Too many requests. Try again in a minute.' }, 429)

  if (!c.env.APP_PASSWORD) return c.json({ error: 'APP_PASSWORD is not set.' }, 500)
  // The client URI-encodes the password because headers cannot carry every character.
  const given = c.req.header('x-password') ?? ''
  if (!(await timingSafeEqual(given, encodeURIComponent(c.env.APP_PASSWORD)))) {
    return c.json({ error: 'Wrong password.' }, 401)
  }
  await next()
})

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Something went wrong on the server.' }, 500)
})

app.get('/files', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT ${PUBLIC_COLUMNS} FROM files WHERE ${LIVE} ORDER BY created_at DESC`,
  )
    .bind(Date.now())
    .all()
  return c.json(results)
})

app.post('/files', async (c) => {
  const name = c.req.query('name')?.trim()
  const minutes = c.req.query('minutes')
  const size = Number(c.req.header('content-length') ?? NaN)
  if (!name || name.length > 255) return c.json({ error: 'File name must be 1 to 255 characters.' }, 400)
  if (parseExpiry(minutes, 0) === undefined) return c.json({ error: 'Invalid timer.' }, 400)
  if (!Number.isInteger(size)) return c.json({ error: 'Content-Length is required.' }, 411)
  if (size > MAX_BYTES) return c.json({ error: 'Files can be up to 64 MB.' }, 413)

  const id = crypto.randomUUID()
  const body = c.req.raw.body?.pipeThrough(new FixedLengthStream(size)) ?? ''
  const res = await b2(c.env, id, {
    method: 'PUT',
    body,
    headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(size) },
  })
  const versionId = res.headers.get('x-amz-version-id')
  if (!res.ok || !versionId) {
    console.error('B2 upload failed', res.status, await res.text())
    return c.json({ error: 'Storage rejected the upload.' }, 502)
  }

  // The timer starts once the upload has finished.
  const now = Date.now()
  try {
    const row = await c.env.DB.prepare(
      `INSERT INTO files (id, version_id, name, size, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING ${PUBLIC_COLUMNS}`,
    )
      .bind(id, versionId, name, size, now, parseExpiry(minutes, now))
      .first()
    return c.json(row, 201)
  } catch (err) {
    await deleteObject(c.env, id, versionId) // no row would ever expire it
    throw err
  }
})

app.get('/files/:id/content', async (c) => {
  const file = await c.env.DB.prepare(`SELECT id FROM files WHERE id = ? AND ${LIVE}`)
    .bind(c.req.param('id'), Date.now())
    .first<{ id: string }>()
  if (!file) return c.json({ error: 'This file has expired or was deleted.' }, 404)

  const res = await b2(c.env, file.id)
  if (!res.ok) {
    console.error('B2 download failed', res.status, await res.text())
    return c.json({ error: 'Storage could not return the file.' }, 502)
  }
  return new Response(res.body, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
})

app.delete('/files/:id', async (c) => {
  const id = c.req.param('id')
  const file = await c.env.DB.prepare('SELECT version_id FROM files WHERE id = ?')
    .bind(id)
    .first<{ version_id: string }>()
  if (file) {
    await deleteObject(c.env, id, file.version_id)
    await c.env.DB.prepare('DELETE FROM files WHERE id = ?').bind(id).run()
  }
  return c.body(null, 204)
})

async function deleteExpired(env: Env) {
  // shortcut: 20 files a minute, which fits the free plan's 50 subrequests per run; raise it on a paid plan
  const { results } = await env.DB.prepare(
    'SELECT id, version_id FROM files WHERE expires_at <= ? ORDER BY expires_at LIMIT 20',
  )
    .bind(Date.now())
    .all<{ id: string; version_id: string }>()

  // A row stays until its object is gone, so failures are retried on the next run.
  await Promise.all(
    results.map(async ({ id, version_id }) => {
      try {
        await deleteObject(env, id, version_id)
        await env.DB.prepare('DELETE FROM files WHERE id = ?').bind(id).run()
      } catch (err) {
        console.error(`Could not delete expired file ${id}`, err)
      }
    }),
  )
}

export default {
  fetch: app.fetch,
  scheduled: (_event, env) => deleteExpired(env),
} satisfies ExportedHandler<Env>
