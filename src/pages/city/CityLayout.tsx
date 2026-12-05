import { NavLink, Outlet } from 'react-router-dom'
import { AlertTriangle, Building2, Coins, Dices, Gavel, LayoutDashboard, ShieldCheck, Star, Trophy, Zap } from 'lucide-react'
import { derive } from '../../game/engine'
import { useCity } from '../../lib/city'
import Mascot from '../../components/Mascot'

export default function CityLayout() {
  const { state, status, persistent, demo, tr, retry } = useCity()
  const d = state ? derive(state) : null

  const tabs = [
    { to: '/city', end: true, label: tr('tab_overview'), icon: LayoutDashboard },
    { to: '/city/board', label: tr('tab_board'), icon: Dices },
    { to: '/city/build', label: tr('tab_build'), icon: Building2 },
    { to: '/city/challenges', label: tr('tab_challenges'), icon: Gavel },
    { to: '/city/leaderboard', label: tr('tab_leaderboard'), icon: Trophy },
  ]

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="grid-bg absolute inset-0" />
        <div className="absolute -left-32 -top-20 h-[320px] w-[320px] rounded-full bg-royal/40 blur-[110px]" />
        <div className="absolute -right-10 top-10 h-[260px] w-[260px] rounded-full bg-lime/15 blur-[110px]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-5 pt-7 sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <Mascot pose="explaining" className="hidden w-16 shrink-0 sm:block" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-lime">
                {tr('title')}
                {demo && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] tracking-wider text-navy-950" data-testid="demo-badge">{tr('demo_badge')}</span>}
              </p>
              <h1 className="font-display truncate text-2xl font-bold sm:text-3xl" data-testid="city-name">{state?.cityName ?? '…'}</h1>
              <p className="mt-0.5 text-sm text-white/60">{tr('tagline')}</p>
            </div>
            {d && state && (
              <dl className="grid w-full grid-cols-4 gap-2 sm:w-auto sm:gap-3" data-testid="city-hud">
                <Hud icon={Coins} color="text-amber-300" label={tr('coins')} value={state.coins.toLocaleString()} testid="hud-coins" />
                <Hud icon={Star} color="text-violet" label={`XP · ${tr('level')} ${d.level}`} value={String(state.xp)} />
                <Hud icon={Zap} color="text-sky" label={tr('moves')} value={String(state.moves)} testid="hud-moves" />
                <Hud icon={ShieldCheck} color="text-lime" label={tr('stability')} value={`${d.stability}%`} />
              </dl>
            )}
          </div>
          <nav className="no-scrollbar -mx-4 mt-6 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label={tr('title')}>
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-lime text-navy-950' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
              >
                <t.icon size={16} /> {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </section>

      {demo && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <p className="flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <AlertTriangle size={18} className="shrink-0" /> <span className="flex-1">{tr('demo_note')}</span>
            <button onClick={retry} className="rounded-xl bg-amber-900/10 px-3 py-1.5 text-xs font-bold hover:bg-amber-900/20">{tr('retry')}</button>
          </p>
        </div>
      )}

      {!persistent && !demo && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <p className="flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"><AlertTriangle size={18} className="shrink-0" /> {tr('not_persistent')}</p>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {status === 'error' && !state ? (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center ring-1 ring-navy-900/5">
            <Mascot pose="thinking" className="mx-auto w-28" />
            <p className="mt-4 font-semibold">{tr('offline')}</p>
            <button onClick={retry} className="mt-4 rounded-2xl bg-navy-900 px-5 py-2.5 font-semibold text-white hover:bg-royal">{tr('retry')}</button>
          </div>
        ) : !state ? (
          <div className="flex items-center justify-center gap-3 py-24 text-navy-900/60" role="status">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-royal border-t-transparent" /> {tr('loading')}
          </div>
        ) : (
          <Outlet />
        )}
      </div>
    </div>
  )
}

function Hud({ icon: Icon, color, label, value, testid }: { icon: typeof Coins; color: string; label: string; value: string; testid?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/8 px-3 py-2 ring-1 ring-white/10 sm:min-w-[104px]">
      <dt className="flex items-center gap-1 truncate text-[11px] font-semibold text-white/60"><Icon size={13} className={color} /> {label}</dt>
      <dd className="font-display truncate text-base font-bold sm:text-lg" data-testid={testid}>{value}</dd>
    </div>
  )
}
