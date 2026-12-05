import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, BookOpen, Building2, Dices, Flame, Landmark, MousePointerClick, Pencil, Target } from 'lucide-react'
import { ACHIEVEMENTS, derive, weekKey } from '../../game/engine'
import { PLOTS } from '../../game/buildings'
import { REWARDS, WEEKLY_GOAL_ACTIVITIES } from '../../game/config'
import { ACH_LABEL, LOG_LABEL } from '../../game/strings'
import { getLesson } from '../../data/lessons'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'
import { CityMap, CityScene } from './Iso'
import { TerritoryCard } from './cards'
import ResourceDashboard from './ResourceDashboard'

export default function Overview() {
  const { state, tr, call, errText, demo } = useCity(false)
  const { lang } = useI18n()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ cityName: '', mayor: '' })
  const [err, setErr] = useState<string | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [now] = useState(() => new Date())
  if (!state) return null
  const d = derive(state, now)
  const wk = state.week[weekKey(now)] ?? 0
  const ownedPlots = PLOTS.filter((p) => state.plots[p.id])
  const selected = PLOTS.find((p) => p.id === sel) ?? ownedPlots.find((p) => state.plots[p.id]?.b) ?? PLOTS[0]
  const labels = Object.fromEntries(PLOTS.map((p) => [p.id, p.name[lang]]))

  const startEdit = () => {
    setForm({ cityName: state.cityName, mayor: state.mayor })
    setEditing(true)
    setErr(null)
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = await call({ type: 'rename', cityName: form.cityName, mayor: form.mayor })
    if (r.ok) setEditing(false)
    else setErr(errText(r.error))
  }

  const earn = [
    { label: tr('r_lecture'), r: REWARDS.lecture },
    { label: tr('r_quiz'), r: REWARDS.quizPass },
    { label: tr('r_perfect'), r: REWARDS.quizPerfect },
    { label: tr('r_challenge'), r: REWARDS.challenge },
    { label: tr('r_focus'), r: REWARDS.focus },
    { label: tr('r_streak'), r: REWARDS.streak },
    { label: tr('r_week'), r: REWARDS.weeklyGoal },
  ]

  return (
    <div className="space-y-5">
      {/* ───── interactive city hero ───── */}
      <section className="grid grid-cols-1 overflow-hidden rounded-3xl bg-white ring-1 ring-navy-900/5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="p-3 sm:p-4">
          <CityScene>
            <div className="px-1 pt-6 sm:px-6" data-testid="overview-map">
              <CityMap state={state} selected={selected.id} onSelect={setSel} labels={labels} />
            </div>
            <p className="absolute bottom-2 left-3 flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-navy-900/60 backdrop-blur">
              <MousePointerClick size={13} /> {tr('tap_tile')}
            </p>
          </CityScene>
        </div>
        <div className="flex flex-col gap-4 border-t border-navy-900/5 p-5 lg:border-l lg:border-t-0">
          {editing ? (
            <form onSubmit={submit} className="grid gap-3">
              <label className="text-sm font-semibold text-navy-900/60">
                {tr('city_name')}
                <input maxLength={24} value={form.cityName} onChange={(e) => setForm({ ...form, cityName: e.target.value })} className="mt-1 w-full rounded-xl bg-mist px-3 py-2.5 text-navy-900 ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-royal" />
              </label>
              <label className="text-sm font-semibold text-navy-900/60">
                {tr('mayor')}
                <input maxLength={24} value={form.mayor} onChange={(e) => setForm({ ...form, mayor: e.target.value })} className="mt-1 w-full rounded-xl bg-mist px-3 py-2.5 text-navy-900 ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-royal" />
              </label>
              <div className="flex gap-2">
                <button className="rounded-xl bg-royal px-4 py-2.5 font-semibold text-white hover:bg-royal-dark">{tr('save')}</button>
                <button type="button" onClick={() => setEditing(false)} className="rounded-xl px-3 py-2.5 font-semibold text-navy-900/60">{tr('cancel')}</button>
              </div>
              {err && <p className="text-sm text-rose-700">{err}</p>}
            </form>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display truncate text-2xl font-bold">{state.cityName}</h2>
                <p className="text-sm text-navy-900/60">{tr('mayor')}: <b className="text-navy-900">{state.mayor}</b> · {tr('dev_level')} {d.devLevel}</p>
              </div>
              <button onClick={startEdit} disabled={demo} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-mist px-3 py-2 text-sm font-semibold hover:bg-[#eceef7] disabled:opacity-40"><Pencil size={14} /> {tr('edit')}</button>
            </div>
          )}

          <TerritoryCard
            key={selected.id}
            plot={selected}
            state={state}
            action={
              <Link to={`/city/build?plot=${selected.id}`} className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2 text-xs font-bold text-white hover:bg-royal">
                {state.plots[selected.id] ? tr('manage') : tr('buy_land')} <ArrowRight size={14} />
              </Link>
            }
          />

          <div className="mt-auto grid grid-cols-3 gap-2">
            <Link to="/city/board" className="flex flex-col items-center gap-1 rounded-2xl bg-navy-900 px-2 py-3 text-xs font-bold text-white hover:bg-royal"><Dices size={18} /> {tr('play')}</Link>
            <Link to="/city/build" className="flex flex-col items-center gap-1 rounded-2xl bg-lime px-2 py-3 text-xs font-bold text-navy-950 hover:bg-[#d4ff4a]"><Building2 size={18} /> {tr('build_now')}</Link>
            <Link to="/theory" className="flex flex-col items-center gap-1 rounded-2xl bg-mist px-2 py-3 text-xs font-bold hover:bg-[#eceef7]"><BookOpen size={18} /> {tr('go_learn')}</Link>
          </div>
        </div>
      </section>

      {/* ───── coins & XP ───── */}
      <ResourceDashboard state={state} />

      {/* ───── my territories ───── */}
      <section className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold">{tr('my_territories')} <span className="text-sm text-navy-900/40">{ownedPlots.length}/12</span></h3>
          <Link to="/city/build" className="flex items-center gap-1 text-sm font-semibold text-royal hover:underline">{tr('all_territories')} <ArrowRight size={14} /></Link>
        </div>
        {ownedPlots.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-mist p-4 text-sm text-navy-900/60">{tr('no_territories')}</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="my-territories">
            {ownedPlots.map((p) => (
              <Link key={p.id} to={`/city/build?plot=${p.id}`} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-royal">
                <TerritoryCard plot={p} state={state} />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ───── progress & activity ───── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
              <p className="flex items-center gap-2 text-sm font-semibold text-royal"><Target size={16} /> {tr('week_goal')}</p>
              <p className="font-display mt-1 text-2xl font-bold">{Math.min(wk, WEEKLY_GOAL_ACTIVITIES)} <span className="text-base text-navy-900/40">/ {WEEKLY_GOAL_ACTIVITIES}</span></p>
              <p className="text-xs text-navy-900/55">{tr('week_goal_sub')} · +{REWARDS.weeklyGoal.coins} {tr('coins').toLowerCase()}</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-lime-dark transition-all" style={{ width: `${Math.min(100, (wk / WEEKLY_GOAL_ACTIVITIES) * 100)}%` }} /></div>
            </div>
            <div className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
              <p className="flex items-center gap-2 text-sm font-semibold text-coral"><Flame size={16} /> {tr('streak')}</p>
              <p className="font-display mt-1 text-2xl font-bold">{d.streak}</p>
              <div className="mt-3 flex gap-1.5">
                {Array.from({ length: 7 }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${i < d.streak ? 'bg-coral' : 'bg-mist'}`} />)}
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
            <h3 className="font-display flex items-center gap-2 font-bold"><Award size={18} className="text-amber-500" /> {tr('achievements')} <span className="text-sm text-navy-900/40">{d.achievements.length}/{ACHIEVEMENTS.length}</span></h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACHIEVEMENTS.map((a) => {
                const has = d.achievements.includes(a)
                return (
                  <span key={a} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${has ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-mist text-navy-900/35'}`}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${has ? 'bg-amber-400 text-white' : 'bg-navy-900/5'}`}>★</span>
                    {ACH_LABEL[a][lang]}
                  </span>
                )
              })}
            </div>
          </section>

          <section className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
            <h3 className="font-display font-bold">{tr('how_earn')}</h3>
            <p className="mt-1 text-sm text-navy-900/60">{tr('how_earn_sub')}</p>
            <ul className="mt-3 divide-y divide-navy-900/5">
              {earn.map((e) => (
                <li key={e.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>{e.label}</span>
                  <span className="flex shrink-0 gap-2 font-semibold"><span className="text-amber-600">+{e.r.coins}</span><span className="text-royal">+{e.r.xp} XP</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-navy-900/50">{tr('guest_note')}</p>
          </section>
        </div>

        <div className="space-y-5">
          {state.missions.length > 0 && (
            <section className="rounded-3xl bg-rose-50 p-5 ring-1 ring-rose-200">
              <h3 className="font-display font-bold text-rose-900">{tr('missions')}</h3>
              <p className="mt-1 text-sm text-rose-900/70">{tr('missions_sub')}</p>
              <ul className="mt-3 space-y-2">
                {state.missions.map((id) => (
                  <li key={id}>
                    <Link to={`/lesson/${id}`} className="group flex items-center gap-3 rounded-2xl bg-white p-3 text-sm font-semibold hover:ring-2 hover:ring-rose-300">
                      <BookOpen size={16} className="shrink-0 text-rose-500" />
                      <span className="flex-1">{getLesson(id)?.title}</span>
                      <ArrowRight size={16} className="text-rose-400 transition group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5">
            <h3 className="font-display flex items-center gap-2 font-bold"><Landmark size={18} className="text-royal" /> {tr('recent')}</h3>
            {state.log.length === 0 ? (
              <p className="mt-3 text-sm text-navy-900/55">{tr('nothing')}</p>
            ) : (
              <ol className="relative mt-4 space-y-3 border-l-2 border-mist pl-4">
                {state.log.slice(0, 10).map((l, i) => (
                  <li key={l.at + i} className="relative text-sm">
                    <span className={`absolute -left-[23px] top-1.5 h-3 w-3 rounded-full ring-2 ring-white ${(l.coins ?? 0) < 0 ? 'bg-navy-900/30' : 'bg-lime-dark'}`} />
                    <span className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 truncate font-medium">{LOG_LABEL[l.k]?.[lang] ?? l.k}</span>
                      {!!l.coins && <span className={`shrink-0 font-semibold ${l.coins > 0 ? 'text-amber-600' : 'text-navy-900/45'}`}>{l.coins > 0 ? '+' : ''}{l.coins}</span>}
                      {!!l.xp && <span className="shrink-0 font-semibold text-royal">+{l.xp} XP</span>}
                    </span>
                    <span className="text-[11px] text-navy-900/40">{new Date(l.at).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ru' ? 'ru-RU' : 'kk-KZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
