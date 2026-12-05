import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Coins, Dices, Scale, ShieldCheck, Star, TrendingDown, TrendingUp } from 'lucide-react'
import { dayKey, derive, type CityState } from '../../game/engine'
import { useCity } from '../../lib/city'

/** Smoothly counts to a new number (respects reduced motion). */
function useCountUp(value: number, ms = 600) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    if (start === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = value
      const id = requestAnimationFrame(() => setShown(value))
      return () => cancelAnimationFrame(id)
    }
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - k, 3)))
      setShown(v)
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return shown
}

/** Coins earned per day for the last 7 days, from the activity log. */
function weekSeries(state: CityState, now: Date) {
  const days = Array.from({ length: 7 }, (_, i) => dayKey(new Date(now.getTime() - (6 - i) * 86400_000)))
  const earned = new Map(days.map((d) => [d, 0]))
  let spent = 0
  const since = now.getTime() - 7 * 86400_000
  for (const l of state.log) {
    const t = Date.parse(l.at)
    if (t < since || !l.coins) continue
    if (l.coins > 0) {
      const d = dayKey(new Date(t))
      if (earned.has(d)) earned.set(d, earned.get(d)! + l.coins)
    } else spent += -l.coins
  }
  const values = days.map((d) => earned.get(d)!)
  const labels = days.map((d) => d.slice(8))
  return { values, labels, total: values.reduce((a, b) => a + b, 0), spent }
}

export default function ResourceDashboard({ state }: { state: CityState }) {
  const { tr } = useCity(false)
  const [now] = useState(() => new Date())
  const d = derive(state, now)
  const coins = useCountUp(state.coins)
  const xp = useCountUp(state.xp)
  const series = weekSeries(state, now)
  const max = Math.max(10, ...series.values)
  const xpSpan = Math.max(1, d.xpNext - d.xpLevelStart)
  const xpPct = Math.min(100, Math.round(((state.xp - d.xpLevelStart) / xpSpan) * 100))

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="resource-dashboard">
      {/* coins */}
      <div className="col-span-2 overflow-hidden rounded-3xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 p-5 text-navy-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-navy-950/70"><Coins size={16} /> {tr('coins')}</p>
            <p className="font-display mt-1 text-4xl font-bold tabular-nums">{coins.toLocaleString()}</p>
          </div>
          <div className="text-right text-xs font-semibold">
            <p className="flex items-center justify-end gap-1"><TrendingUp size={14} /> +{series.total} <span className="font-medium text-navy-950/60">· {tr('earned_week')}</span></p>
            <p className="mt-1 flex items-center justify-end gap-1 text-navy-950/70"><TrendingDown size={14} /> −{series.spent} <span className="font-medium text-navy-950/55">· {tr('spent_week')}</span></p>
          </div>
        </div>
        <div className="mt-4 flex h-16 items-end gap-1.5" aria-label={tr('earned_week')}>
          {series.values.map((v, i) => (
            <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`+${v}`}>
              <span className={`w-full rounded-md ${i === 6 ? 'bg-navy-950' : v > 0 ? 'bg-white/75' : 'bg-navy-950/10'}`} style={{ height: `${Math.max(8, (v / max) * 78)}%` }} />
              <span className="text-[9px] font-bold text-navy-950/55">{series.labels[i]}</span>
            </span>
          ))}
        </div>
      </div>

      {/* xp ring */}
      <div className="col-span-2 flex items-center gap-4 rounded-3xl bg-navy-900 p-5 text-white sm:col-span-1">
        <Ring pct={xpPct} color="#9b6bff" track="rgba(255,255,255,.1)">
          <span className="font-display text-lg font-bold">{d.level}</span>
        </Ring>
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs font-semibold text-violet"><Star size={13} /> XP · {tr('level')} {d.level}</p>
          <p className="font-display text-2xl font-bold tabular-nums">{xp}</p>
          <p className="text-[11px] text-white/55">{d.xpNext - state.xp} {tr('to_next')}</p>
        </div>
      </div>

      {/* rolls */}
      <div className="col-span-2 flex items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 sm:col-span-1">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky/15 text-sky"><Dices size={28} /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-navy-900/55">{tr('moves')}</p>
          <p className="font-display text-2xl font-bold">{state.moves}</p>
          <p className="text-[11px] text-navy-900/50">{tr('free_tomorrow')}</p>
        </div>
      </div>

      {/* gauges */}
      <Gauge icon={ShieldCheck} label={tr('stability')} value={d.stability} color="#e11d48" />
      <Gauge icon={Scale} label={tr('literacy')} value={d.literacy} color="#16a34a" />
      <div className="col-span-2 grid grid-cols-3 gap-3">
        <Mini label={tr('plots')} value={`${d.plots}/12`} />
        <Mini label={tr('buildings')} value={String(d.buildings)} />
        <Mini label={tr('dev_level')} value={String(d.devLevel)} />
      </div>
    </section>
  )
}

function Ring({ pct, color, track, children }: { pct: number; color: string; track: string; children: ReactNode }) {
  const r = 26, c = 2 * Math.PI * r
  return (
    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke={track} strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      {children}
    </span>
  )
}

function Gauge({ icon: Icon, label, value, color }: { icon: typeof Coins; label: string; value: number; color: string }) {
  // half-circle gauge
  const r = 34, len = Math.PI * r
  return (
    <div className="rounded-3xl bg-white p-4 ring-1 ring-navy-900/5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-navy-900/55"><Icon size={14} style={{ color }} /> {label}</p>
      <div className="relative mx-auto mt-1 w-full max-w-[150px]">
        <svg viewBox="0 0 84 48" className="w-full" role="img" aria-label={`${label}: ${value}`}>
          <path d="M8 44 A34 34 0 0 1 76 44" fill="none" stroke="#eef0f7" strokeWidth="8" strokeLinecap="round" />
          <path d="M8 44 A34 34 0 0 1 76 44" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len - (len * Math.min(100, value)) / 100} style={{ transition: 'stroke-dashoffset .6s' }} />
        </svg>
        <span className="font-display absolute inset-x-0 bottom-0 text-center text-xl font-bold">{value}<span className="text-xs text-navy-900/40">/100</span></span>
      </div>
    </div>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col justify-center rounded-2xl bg-white px-3 py-3 ring-1 ring-navy-900/5">
      <p className="truncate text-[11px] font-semibold text-navy-900/55">{label}</p>
      <p className="font-display text-lg font-bold">{value}</p>
    </div>
  )
}
