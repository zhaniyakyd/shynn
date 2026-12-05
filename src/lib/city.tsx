/**
 * Client side of My City. Holds the server's copy of the city and sends intents to /api/city.
 * The browser never changes coins/XP itself; localStorage keeps only the guest token (identity).
 *
 * DEMO MODE: if the API is unreachable (no /api/city on the deploy, no database, offline), the
 * provider switches to mock data from src/game/mock (dynamic import, in memory, nothing saved)
 * and exposes `demo: true` so the UI shows a clear "Demo" badge.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Coins, Sparkles, Star, Zap } from 'lucide-react'
import type { Action, CityState, Granted, Result } from '../game/engine'
import { ct, ERROR_LABEL, LOG_LABEL, type CKey } from '../game/strings'
import { useI18n } from './i18n'
import { load, save } from './storage'

type CallOut = { ok: true; result: Result } | { ok: false; error: string; detail?: Record<string, unknown> }

type Toast = { id: number; g: Granted }

type Ctx = {
  state: CityState | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  persistent: boolean
  /** true = running on mock data because the backend is unavailable */
  demo: boolean
  error: string | null
  ensure: () => void
  retry: () => void
  call: (a: Action) => Promise<CallOut>
  /** Fire-and-forget report from Learning / Focus pages (creates the guest city if needed). */
  report: (a: Action) => Promise<CallOut>
  tr: (k: CKey) => string
  errText: (code: string) => string
}

const CityCtx = createContext<Ctx | null>(null)
const TOKEN_KEY = 'city:token'

export function CityProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n()
  const [state, setState] = useState<CityState | null>(null)
  const [status, setStatus] = useState<Ctx['status']>('idle')
  const [persistent, setPersistent] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [demo, setDemo] = useState(false)
  const demoRef = useRef<CityState | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const tid = useRef(0)

  const pushToasts = useCallback((gs: Granted[]) => {
    if (!gs.length) return
    const items = gs.map((g) => ({ id: ++tid.current, g }))
    setToasts((t) => [...t, ...items].slice(-4))
    for (const it of items) setTimeout(() => setToasts((t) => t.filter((x) => x.id !== it.id)), 4200)
  }, [])

  const send = useCallback(async (action: Action): Promise<CallOut> => {
    // serialize calls from this tab so responses apply in order
    const enterDemo = async (): Promise<CallOut> => {
      const mock = await import('../game/mock')
      demoRef.current = mock.mockCity()
      setDemo(true)
      setState(demoRef.current)
      setStatus('ready')
      setError(null)
      return { ok: true, result: { granted: [] } }
    }
    const runDemo = async (): Promise<CallOut> => {
      const mock = await import('../game/mock')
      try {
        const { state: next, result } = mock.mockApply(demoRef.current!, action)
        demoRef.current = next
        setState(next)
        pushToasts(result.granted)
        return { ok: true, result }
      } catch (e) {
        const code = (e as { code?: string }).code ?? 'error'
        return { ok: false, error: code, detail: (e as { detail?: Record<string, unknown> }).detail }
      }
    }
    const run = async (): Promise<CallOut> => {
      if (demoRef.current) return runDemo()
      try {
        const token = load<string | null>(TOKEN_KEY, null)
        const res = await fetch('./api/city', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ action }),
        })
        const body = (await res.json().catch(() => ({}))) as {
          token?: string; state?: CityState; result?: Result; error?: string; detail?: Record<string, unknown>; persistent?: boolean
        }
        if (body.token) save(TOKEN_KEY, body.token)
        if (body.state) {
          setState(body.state)
          setStatus('ready')
          setError(null)
        }
        if (typeof body.persistent === 'boolean') setPersistent(body.persistent)
        const unreachable = !body.state && (res.status === 404 || res.status === 405 || res.status >= 500)
        if (unreachable && action.type === 'get') return enterDemo()
        if (!res.ok || body.error) {
          if (!body.state && action.type === 'get') {
            setStatus('error')
            setError(body.error ?? 'network')
          }
          return { ok: false, error: body.error ?? 'network', detail: body.detail }
        }
        pushToasts(body.result?.granted ?? [])
        return { ok: true, result: body.result ?? { granted: [] } }
      } catch {
        if (action.type === 'get') return enterDemo()
        return { ok: false, error: 'network' }
      }
    }
    const p = queue.current.then(run, run)
    queue.current = p
    return p
  }, [pushToasts])

  const ensure = useCallback(() => {
    if (status === 'idle') {
      setStatus('loading')
      void send({ type: 'get' })
    }
  }, [status, send])
  const retry = useCallback(() => {
    demoRef.current = null
    setDemo(false)
    setStatus('loading')
    void send({ type: 'get' })
  }, [send])

  const tr = useCallback((k: CKey) => ct(lang, k), [lang])
  const errText = useCallback((code: string) => ERROR_LABEL[code]?.[lang] ?? code, [lang])

  const value = useMemo<Ctx>(() => ({ state, status, persistent, demo, error, ensure, retry, call: send, report: send, tr, errText }), [state, status, persistent, demo, error, ensure, retry, send, tr, errText])

  return (
    <CityCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-72 flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast-in flex items-center gap-3 rounded-2xl bg-navy-900 px-4 py-3 text-sm text-white shadow-2xl ring-1 ring-white/10">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime text-navy-950"><Sparkles size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{LOG_LABEL[t.g.k]?.[lang] ?? t.g.k}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-white/75">
                {t.g.coins > 0 && <span className="flex items-center gap-1 text-amber-300"><Coins size={12} /> +{t.g.coins}</span>}
                {t.g.xp > 0 && <span className="flex items-center gap-1 text-violet"><Star size={12} /> +{t.g.xp} XP</span>}
                {t.g.moves > 0 && <span className="flex items-center gap-1 text-sky"><Zap size={12} /> +{t.g.moves}</span>}
              </span>
            </span>
          </div>
        ))}
      </div>
    </CityCtx.Provider>
  )
}

export function useCity(autoload = true) {
  const c = useContext(CityCtx)
  if (!c) throw new Error('useCity outside CityProvider')
  const { ensure } = c
  useEffect(() => {
    if (autoload) ensure()
  }, [autoload, ensure])
  return c
}
