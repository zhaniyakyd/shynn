/**
 * Vercel serverless function for My City.
 *
 *   POST /api/city   { action: Action }   Authorization: Bearer <player token>
 *        → { token, state, result, persistent }
 *        If the token is missing or invalid a new guest player is created and its token returned.
 *   GET  /api/city?view=leaderboard
 *        → { players: Summary[], persistent }
 *
 * The game engine (src/game/engine.ts) runs here, never in the browser: the client sends intents
 * only, and every coin/XP change, dice roll, purchase and reward is validated server-side.
 */
import { apply, GameError, newCity, normalize, parseAction, summary, type CityState, type Summary } from '../src/game/engine'
import { getStore, issueToken, transact, verifyToken } from './_lib/store'

const cityKey = (id: string) => `city:${id}`
const BOARD_KEY = 'city:leaderboard'

export async function POST(request: Request): Promise<Response> {
  const len = Number(request.headers.get('content-length') ?? 0)
  if (len > 16_000) return json({ error: 'too_large' }, 413)

  let body: { action?: unknown }
  try {
    body = (await request.json()) as { action?: unknown }
  } catch {
    return json({ error: 'bad_request' }, 400)
  }

  let action
  try {
    action = parseAction(body.action)
  } catch (e) {
    return json({ error: e instanceof GameError ? e.code : 'bad_action' }, 400)
  }

  const store = getStore()
  const auth = request.headers.get('authorization') ?? ''
  let id = verifyToken(auth.replace(/^Bearer\s+/i, ''))
  let token: string | undefined
  if (!id) {
    const issued = issueToken()
    id = issued.id
    token = issued.token
  }
  const playerId = id

  try {
    return await transact(store, cityKey(playerId), async () => {
      const now = new Date()
      const raw = await store.get(cityKey(playerId))
      const current: CityState = raw ? normalize(JSON.parse(raw) as CityState, now) : newCity(playerId, now)
      try {
        const { state, result } = apply(current, action, { now, rng: Math.random })
        if (action.type !== 'get' || !raw) {
          await store.set(cityKey(playerId), JSON.stringify(state))
          await store.hset(BOARD_KEY, playerId, JSON.stringify(summary(state, now)))
        }
        return json({ token, state, result, persistent: store.persistent })
      } catch (e) {
        if (e instanceof GameError) return json({ token, error: e.code, detail: e.detail, state: current, persistent: store.persistent }, 400)
        throw e
      }
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg === 'busy') return json({ error: 'busy' }, 409)
    console.error('[city] storage error', msg)
    return json({ error: 'storage_error' }, 503)
  }
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  if (url.searchParams.get('view') !== 'leaderboard') return json({ error: 'not_found' }, 404)
  const store = getStore()
  try {
    const all = await store.hgetall(BOARD_KEY)
    const players = Object.values(all)
      .map((v) => {
        try {
          return JSON.parse(v) as Summary
        } catch {
          return null
        }
      })
      .filter((p): p is Summary => !!p)
      .sort((a, b) => b.score - a.score)
      .slice(0, 100)
    return json({ players, persistent: store.persistent })
  } catch (e) {
    console.error('[city] leaderboard error', e instanceof Error ? e.message : e)
    return json({ error: 'storage_error' }, 503)
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}
