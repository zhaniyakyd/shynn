import { useEffect, useRef, useState } from 'react'
import { Coffee, Pause, Play, RotateCcw, Settings2, Target, Trash2, Brain } from 'lucide-react'
import { load, save } from '../lib/storage'
import { lessons } from '../data/lessons'
import { useCity } from '../lib/city'

type Mode = 'focus' | 'break'
type Session = { at: string; minutes: number; topic: string }

const today = () => new Date().toISOString().slice(0, 10)

export default function Focus() {
  const [cfg, setCfg] = useState(() => load('focus:cfg', { focus: 25, brk: 5, goal: 50 }))
  const [mode, setMode] = useState<Mode>('focus')
  const total = (mode === 'focus' ? cfg.focus : cfg.brk) * 60
  const [left, setLeft] = useState(total)
  const [running, setRunning] = useState(false)
  const [topic, setTopic] = useState(() => load('focus:topic', ''))
  const [history, setHistory] = useState<Session[]>(() => load('focus:history', []))
  const [showSettings, setShowSettings] = useState(false)
  const endAt = useRef<number | null>(null)
  const { report, tr } = useCity(false)
  // My City: a focus session is registered on the server when it starts from full length
  const startedFresh = useRef(false)

  useEffect(() => { save('focus:cfg', cfg) }, [cfg])
  useEffect(() => { save('focus:history', history) }, [history])
  useEffect(() => { save('focus:topic', topic) }, [topic])

  // reset when mode or durations change while stopped
  useEffect(() => {
    if (!running) setLeft(total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cfg.focus, cfg.brk])

  useEffect(() => {
    if (!running) return
    if (mode === 'focus' && left === total) {
      startedFresh.current = true
      void report({ type: 'focusStart', minutes: cfg.focus })
    }
    endAt.current = Date.now() + left * 1000
    const id = setInterval(() => {
      const remain = Math.max(0, Math.round(((endAt.current ?? 0) - Date.now()) / 1000))
      setLeft(remain)
      if (remain === 0) {
        clearInterval(id)
        setRunning(false)
        beep()
        if (mode === 'focus') {
          if (startedFresh.current) void report({ type: 'focusDone' })
          startedFresh.current = false
          setHistory((h) => [{ at: new Date().toISOString(), minutes: cfg.focus, topic: topic || 'Еркін оқу' }, ...h].slice(0, 50))
          setMode('break')
        } else {
          setMode('focus')
        }
      }
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  useEffect(() => {
    const mm = String(Math.floor(left / 60)).padStart(2, '0')
    const ss = String(left % 60).padStart(2, '0')
    document.title = running ? `${mm}:${ss} · SHYŃ Focus` : 'SHYŃ — Құқығыңды біл'
    return () => { document.title = 'SHYŃ — Құқығыңды біл' }
  }, [left, running])

  const todayMin = history.filter((s) => s.at.slice(0, 10) === today()).reduce((a, s) => a + s.minutes, 0)
  const goalPct = Math.min(100, Math.round((todayMin / Math.max(1, cfg.goal)) * 100))
  const pct = 1 - left / total
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const R = 120
  const C = 2 * Math.PI * R
  const accent = mode === 'focus' ? '#6d3df5' : '#38bdf8'

  const switchMode = (m: Mode) => {
    setRunning(false)
    setMode(m)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Focus Room</h1>
          <p className="mt-2 text-navy-900/60">Өзіңе уақыт бөл. Біліміңді жетілдір.</p>
          <p className="mt-1 text-xs text-navy-900/45">{tr('focus_reward_note')}</p>
        </div>
        <button onClick={() => setShowSettings((s) => !s)} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-navy-900/30" aria-expanded={showSettings}>
          <Settings2 size={16} /> Баптаулар
        </button>
      </div>

      {showSettings && (
        <div className="mt-5 grid gap-4 rounded-3xl bg-white p-6 ring-1 ring-navy-900/5 sm:grid-cols-3">
          <NumField label="Фокус (мин)" value={cfg.focus} min={1} max={120} onChange={(v) => setCfg({ ...cfg, focus: v })} disabled={running} />
          <NumField label="Үзіліс (мин)" value={cfg.brk} min={1} max={60} onChange={(v) => setCfg({ ...cfg, brk: v })} disabled={running} />
          <NumField label="Күнделікті мақсат (мин)" value={cfg.goal} min={5} max={600} onChange={(v) => setCfg({ ...cfg, goal: v })} />
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {/* timer */}
        <div className="flex flex-col items-center rounded-[32px] bg-white p-6 ring-1 ring-navy-900/5 sm:p-10">
          <div className="flex rounded-2xl bg-mist p-1" role="tablist">
            <button role="tab" aria-selected={mode === 'focus'} onClick={() => switchMode('focus')} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${mode === 'focus' ? 'bg-royal text-white' : 'text-navy-900/60'}`}>
              <Brain size={16} /> Фокус
            </button>
            <button role="tab" aria-selected={mode === 'break'} onClick={() => switchMode('break')} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${mode === 'break' ? 'bg-sky text-white' : 'text-navy-900/60'}`}>
              <Coffee size={16} /> Үзіліс
            </button>
          </div>

          <div className="relative mt-8 w-full max-w-[300px]">
            <svg viewBox="0 0 280 280" className="w-full -rotate-90">
              <circle cx="140" cy="140" r={R} fill="none" stroke="#eef0f7" strokeWidth="14" />
              <circle cx="140" cy="140" r={R} fill="none" stroke={accent} strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: 'stroke-dashoffset .3s linear' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-5xl font-bold tabular-nums sm:text-6xl" aria-live="polite">{mm}:{ss}</span>
              <span className="mt-2 text-sm font-semibold uppercase tracking-wider" style={{ color: accent }}>{mode === 'focus' ? 'Фокус' : 'Үзіліс'}</span>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <button onClick={() => setRunning((r) => !r)} className="flex h-16 items-center gap-2 rounded-2xl bg-navy-900 px-8 text-lg font-bold text-white transition hover:bg-royal">
              {running ? <><Pause size={22} /> Кідірту</> : <><Play size={22} /> Бастау</>}
            </button>
            <button onClick={() => { setRunning(false); setLeft(total) }} className="flex h-16 w-16 items-center justify-center rounded-2xl bg-mist text-navy-900/70 hover:bg-[#eceef7]" aria-label="Қалпына келтіру">
              <RotateCcw size={22} />
            </button>
          </div>

          <label className="mt-8 w-full max-w-sm">
            <span className="text-sm font-semibold text-navy-900/60">Бүгін не оқимын?</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className="mt-1 w-full rounded-xl bg-mist px-4 py-3 ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-royal">
              <option value="">Еркін оқу</option>
              {lessons.map((l) => <option key={l.id} value={l.title}>{l.title}</option>)}
            </select>
          </label>
        </div>

        {/* goal + history */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-navy-900 p-6 text-white">
            <p className="flex items-center gap-2 text-sm font-semibold text-lime"><Target size={16} /> Күнделікті мақсат</p>
            <p className="font-display mt-3 text-3xl font-bold">{todayMin} <span className="text-lg text-white/50">/ {cfg.goal} мин</span></p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${goalPct}%` }} />
            </div>
            <p className="mt-2 text-sm text-white/60">{goalPct >= 100 ? 'Мақсат орындалды!' : `${goalPct}% орындалды`}</p>
          </div>

          <div className="rounded-3xl bg-white p-6 ring-1 ring-navy-900/5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Сессиялар тарихы</h2>
              {history.length > 0 && (
                <button onClick={() => setHistory([])} className="flex items-center gap-1 text-xs font-semibold text-navy-900/40 hover:text-coral"><Trash2 size={14} /> Тазалау</button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="mt-4 text-sm text-navy-900/55">Әзірге аяқталған сессия жоқ. Бірінші фокус-сессияны баста!</p>
            ) : (
              <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
                {history.map((s) => (
                  <li key={s.at} className="flex items-center gap-3 rounded-xl bg-mist p-3 text-sm">
                    <Brain size={16} className="shrink-0 text-royal" />
                    <span className="min-w-0 flex-1 truncate">{s.topic}</span>
                    <span className="shrink-0 font-semibold">{s.minutes} мин</span>
                    <span className="shrink-0 text-xs text-navy-900/45">{new Date(s.at).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function NumField({ label, value, min, max, onChange, disabled }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-navy-900/60">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const v = Math.round(Number(e.target.value))
          if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)))
        }}
        className="mt-1 w-full rounded-xl bg-mist px-4 py-3 text-lg font-semibold ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-royal disabled:opacity-50"
      />
    </label>
  )
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = 880
    g.gain.setValueAtTime(0.15, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.8)
  } catch {
    /* audio not available */
  }
}
