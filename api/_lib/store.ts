/**
 * Storage for My City.
 *
 *  • Production: Upstash Redis / Vercel KV over the REST API (no SDK needed).
 *    Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN  (or KV_REST_API_URL + KV_REST_API_TOKEN).
 *  • Local dev (`npm run dev`): JSON file in .data/ — works without any setup.
 *  • Vercel without KV configured: in-memory fallback, reported to the UI as `persistent: false`.
 *
 * Every mutation goes through `transact`, which holds a per-player lock, so two parallel requests
 * can't both spend the same coins or claim the same reward.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export interface Store {
  readonly kind: 'redis' | 'file' | 'memory'
  readonly persistent: boolean
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  hset(key: string, field: string, value: string): Promise<void>
  hgetall(key: string): Promise<Record<string, string>>
  lock(key: string): Promise<() => Promise<void>>
}

// ───────── Redis (REST) ─────────
class RedisStore implements Store {
  readonly kind = 'redis'
  readonly persistent = true
  private url: string
  private token: string
  constructor(url: string, token: string) {
    this.url = url.replace(/\/$/, '')
    this.token = token
  }
  private async cmd<T = unknown>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    })
    const data = (await res.json()) as { result?: T; error?: string }
    if (!res.ok || data.error) throw new Error(`redis: ${data.error ?? res.status}`)
    return data.result as T
  }
  get(key: string) {
    return this.cmd<string | null>('GET', key)
  }
  async set(key: string, value: string) {
    await this.cmd('SET', key, value)
  }
  async hset(key: string, field: string, value: string) {
    await this.cmd('HSET', key, field, value)
  }
  async hgetall(key: string) {
    const flat = await this.cmd<string[] | null>('HGETALL', key)
    const out: Record<string, string> = {}
    for (let i = 0; flat && i < flat.length; i += 2) out[flat[i]] = flat[i + 1]
    return out
  }
  async lock(key: string) {
    const lockKey = `lock:${key}`
    const id = randomBytes(8).toString('hex')
    for (let i = 0; i < 40; i++) {
      const ok = await this.cmd<string | null>('SET', lockKey, id, 'NX', 'PX', 5000)
      if (ok === 'OK') {
        return async () => {
          // release only our own lock
          await this.cmd('EVAL', "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end", 1, lockKey, id)
        }
      }
      await new Promise((r) => setTimeout(r, 75))
    }
    throw new Error('busy')
  }
}

// ───────── File / memory ─────────
type Db = { kv: Record<string, string>; h: Record<string, Record<string, string>> }

class LocalStore implements Store {
  readonly kind: 'file' | 'memory'
  readonly persistent: boolean
  private db: Db | null = null
  private chain = new Map<string, Promise<void>>()
  private file: string | null
  constructor(file: string | null) {
    this.file = file
    this.kind = file ? 'file' : 'memory'
    this.persistent = !!file
  }
  private async load(): Promise<Db> {
    if (this.db) return this.db
    if (this.file) {
      try {
        this.db = JSON.parse(await readFile(this.file, 'utf8')) as Db
      } catch {
        this.db = { kv: {}, h: {} }
      }
    } else this.db = { kv: {}, h: {} }
    return this.db
  }
  private async flush() {
    if (!this.file || !this.db) return
    await mkdir(dirname(this.file), { recursive: true })
    const tmp = this.file + '.tmp'
    await writeFile(tmp, JSON.stringify(this.db))
    await rename(tmp, this.file)
  }
  async get(key: string) {
    return (await this.load()).kv[key] ?? null
  }
  async set(key: string, value: string) {
    ;(await this.load()).kv[key] = value
    await this.flush()
  }
  async hset(key: string, field: string, value: string) {
    const db = await this.load()
    ;(db.h[key] ??= {})[field] = value
    await this.flush()
  }
  async hgetall(key: string) {
    return { ...((await this.load()).h[key] ?? {}) }
  }
  async lock(key: string) {
    const prev = this.chain.get(key) ?? Promise.resolve()
    let release!: () => void
    const mine = new Promise<void>((r) => (release = r))
    const tail = prev.then(() => mine)
    this.chain.set(key, tail)
    await prev
    return async () => {
      release()
      if (this.chain.get(key) === tail) this.chain.delete(key)
    }
  }
}

let cached: Store | null = null
export function getStore(): Store {
  if (cached) return cached
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  if (url && token) cached = new RedisStore(url, token)
  else if (process.env.VERCEL) cached = new LocalStore(null)
  else cached = new LocalStore(process.env.CITY_DATA_FILE || join(process.cwd(), '.data', 'city-db.json'))
  return cached
}

/** For tests. */
export function setStore(s: Store | null) {
  cached = s
}

export async function transact<T>(store: Store, key: string, fn: () => Promise<T>): Promise<T> {
  const release = await store.lock(key)
  try {
    return await fn()
  } finally {
    await release()
  }
}

// ───────── Player identity: signed guest token ─────────
// The platform has no login yet ("Guest mode"). A player id is issued by the server and signed,
// so a client can't impersonate another player or forge an id. Swap this for real auth later —
// the game only needs a stable player id.
function secret() {
  const s = process.env.CITY_TOKEN_SECRET || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  return s || 'shyn-dev-secret-change-me'
}
const sign = (id: string) => createHmac('sha256', secret()).update(`city:${id}`).digest('base64url').slice(0, 32)

export function issueToken(): { id: string; token: string } {
  const id = randomBytes(12).toString('base64url')
  return { id, token: `${id}.${sign(id)}` }
}

export function verifyToken(token: string | null | undefined): string | null {
  if (!token || typeof token !== 'string' || token.length > 200) return null
  const [id, sig] = token.split('.')
  if (!id || !sig || !/^[A-Za-z0-9_-]{8,40}$/.test(id)) return null
  const expected = Buffer.from(sign(id))
  const got = Buffer.from(sig)
  return expected.length === got.length && timingSafeEqual(expected, got) ? id : null
}
