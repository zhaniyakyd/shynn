import { useEffect, useState } from 'react'
import { Award, Building2, Crown, Gavel, Scale, Trophy } from 'lucide-react'
import type { Summary } from '../../game/engine'
import { useCity } from '../../lib/city'

type Metric = 'score' | 'development' | 'literacy' | 'challenges' | 'achievements'

export default function Leaderboard() {
  const { state, tr, demo } = useCity(false)
  const [players, setPlayers] = useState<Summary[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [metric, setMetric] = useState<Metric>('score')

  useEffect(() => {
    let alive = true
    if (demo && state) {
      // DEMO MODE: fictional rivals from src/game/mock (no backend available)
      void import('../../game/mock').then((m) => alive && setPlayers(m.mockLeaderboard(state)))
      return () => {
        alive = false
      }
    }
    fetch('./api/city?view=leaderboard')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((b: { players: Summary[] }) => alive && setPlayers(b.players))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
    // refetch whenever the city changes so "you" stays current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.updatedAt, demo])

  const metrics: { id: Metric; label: string; icon: typeof Trophy }[] = [
    { id: 'score', label: tr('score'), icon: Trophy },
    { id: 'development', label: tr('development'), icon: Building2 },
    { id: 'literacy', label: tr('literacy'), icon: Scale },
    { id: 'challenges', label: tr('challenges_solved'), icon: Gavel },
    { id: 'achievements', label: tr('achievements'), icon: Award },
  ]
  const sorted = [...(players ?? [])].sort((a, b) => b[metric] - a[metric] || b.score - a.score)
  const fmt = (p: Summary) => (metric === 'literacy' ? `${p.literacy}/100` : String(p[metric]))

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">{tr('lb_title')}</h2>
        <p className="mt-1 text-navy-900/60">{tr('lb_sub')}</p>
      </div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist">
        {metrics.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={metric === m.id}
            onClick={() => setMetric(m.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${metric === m.id ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-navy-900/10 hover:ring-navy-900/30'}`}
          >
            <m.icon size={15} /> {m.label}
          </button>
        ))}
      </div>

      {failed ? (
        <p className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">{tr('offline')}</p>
      ) : !players ? (
        <p className="py-10 text-center text-navy-900/50">{tr('loading')}</p>
      ) : sorted.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-navy-900/60">{tr('empty_lb')}</p>
      ) : (
        <ol className="overflow-hidden rounded-3xl bg-white ring-1 ring-navy-900/5" data-testid="leaderboard">
          {sorted.map((p, i) => {
            const me = p.id === state?.id
            return (
              <li key={p.id} className={`flex items-center gap-3 border-b border-navy-900/5 px-4 py-3 last:border-0 sm:gap-4 sm:px-5 ${me ? 'bg-lime/20' : ''}`}>
                <span className={`font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${i === 0 ? 'bg-amber-400 text-navy-950' : i === 1 ? 'bg-slate-300' : i === 2 ? 'bg-orange-300' : 'bg-mist text-navy-900/60'}`}>
                  {i === 0 ? <Crown size={16} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.cityName} {me && <span className="ml-1 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold text-lime">{tr('you')}</span>}</span>
                  <span className="block truncate text-xs text-navy-900/55">{tr('mayor')}: {p.mayor} · {tr('level')} {p.level} · {p.buildings} {tr('buildings').toLowerCase()}</span>
                </span>
                <span className="hidden gap-4 text-xs text-navy-900/55 md:flex">
                  <span title={tr('literacy')}><Scale size={12} className="inline" /> {p.literacy}</span>
                  <span title={tr('challenges_solved')}><Gavel size={12} className="inline" /> {p.challenges}</span>
                  <span title={tr('achievements')}><Award size={12} className="inline" /> {p.achievements}</span>
                </span>
                <span className="font-display w-20 shrink-0 text-right text-lg font-bold">{fmt(p)}</span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
