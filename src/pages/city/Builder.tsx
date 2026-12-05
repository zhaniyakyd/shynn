import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpCircle, Coins, Lock, MapPin, Percent, ShieldCheck, Star } from 'lucide-react'
import { BUILDINGS, buildingsForZone, getBuilding, getPlot, MAX_LEVEL, PLOTS, ZONE_COLOR, ZONE_LABEL, type BuildingDef } from '../../game/buildings'
import { reqStatus, upgradeCost, type CityState } from '../../game/engine'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'
import { CityMap, CityScene, IsoBuilding } from './Iso'
import { BuildingCard, TerritoryCard } from './cards'
import { ReqList } from './parts'

export default function Builder() {
  const { state, tr } = useCity(false)
  const { lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<'all' | 'owned' | 'sale'>('all')
  if (!state) return null
  const fromUrl = params.get('plot')
  const selected = fromUrl && getPlot(fromUrl) ? fromUrl : PLOTS.find((p) => state.plots[p.id])?.id ?? 'p1'
  const setSel = (id: string) => {
    setParams({ plot: id }, { replace: true })
    if (window.matchMedia('(max-width: 1023px)').matches) setTimeout(() => document.getElementById('plot-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  const labels = Object.fromEntries(PLOTS.map((p) => [p.id, p.name[lang]]))
  const list = PLOTS.filter((p) => (filter === 'all' ? true : filter === 'owned' ? !!state.plots[p.id] : !state.plots[p.id]))

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="rounded-3xl bg-white p-3 ring-1 ring-navy-900/5 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm font-semibold text-navy-900/60">{tr('select_plot')}</p>
            {state.upgradeDiscount && <span className="flex items-center gap-1 rounded-full bg-royal/10 px-3 py-1 text-xs font-bold text-royal"><Percent size={13} /> {tr('discount_active')}</span>}
          </div>
          <CityScene className="mt-2">
            <div className="px-1 pt-6 sm:px-4" data-testid="city-map">
              <CityMap state={state} selected={selected} onSelect={setSel} labels={labels} />
            </div>
          </CityScene>
          <ul className="mt-2 flex flex-wrap gap-3 px-1 text-xs font-semibold text-navy-900/60">
            {(Object.keys(ZONE_LABEL) as (keyof typeof ZONE_LABEL)[]).map((z) => (
              <li key={z} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded" style={{ background: ZONE_COLOR[z] }} /> <ZoneName z={z} /></li>
            ))}
          </ul>
        </section>
        <PlotPanel key={selected} state={state} plotId={selected} />
      </div>

      <section className="rounded-3xl bg-white p-4 ring-1 ring-navy-900/5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{tr('all_territories')}</h2>
          <div className="flex rounded-xl bg-mist p-1 text-xs font-bold" role="group">
            {(['all', 'owned', 'sale'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`rounded-lg px-3 py-1.5 ${filter === f ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-900/55'}`}>
                {tr(f === 'all' ? 'filter_all' : f === 'owned' ? 'filter_owned' : 'filter_sale')}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="territory-grid">
          {list.map((p) => <TerritoryCard key={p.id} plot={p} state={state} selected={p.id === selected} onClick={() => setSel(p.id)} />)}
        </div>
      </section>

      <Catalog state={state} />
    </div>
  )
}

function ZoneName({ z }: { z: keyof typeof ZONE_LABEL }) {
  const { lang } = useI18n()
  return <>{ZONE_LABEL[z][lang]}</>
}

function Effect({ def, level }: { def: BuildingDef; level: number }) {
  const { tr } = useCity(false)
  const e = def.perLevel
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
      {e.stability > 0 && <span className="flex items-center gap-1 text-lime-dark"><ShieldCheck size={13} /> +{e.stability * level}% {tr('effect_stab')}</span>}
      {e.xpBonus > 0 && <span className="flex items-center gap-1 text-royal"><Star size={13} /> +{e.xpBonus * level}% {tr('effect_xp')}</span>}
      {e.coinBonus > 0 && <span className="flex items-center gap-1 text-amber-600"><Coins size={13} /> +{e.coinBonus * level}% {tr('effect_coin')}</span>}
    </span>
  )
}

function PlotPanel({ state, plotId }: { state: CityState; plotId: string }) {
  const { call, tr, errText } = useCity(false)
  const { lang } = useI18n()
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const plot = getPlot(plotId)!
  const owned = state.plots[plot.id]
  const b = owned?.b
  const def = b ? getBuilding(b.type)! : null

  const act = async (a: Parameters<typeof call>[0]) => {
    setBusy(true)
    setErr(null)
    const r = await call(a)
    setBusy(false)
    if (!r.ok) setErr(errText(r.error))
  }

  return (
    <section id="plot-panel" className="scroll-mt-20 space-y-4 rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 lg:sticky lg:top-20 lg:self-start" data-testid="plot-panel">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: ZONE_COLOR[plot.zone] }}><MapPin size={20} /></span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold leading-tight">{plot.name[lang]}</h2>
          <p className="text-sm text-navy-900/60">{tr('zone')}: {ZONE_LABEL[plot.zone][lang]} · {owned ? <b className="text-lime-dark">{tr('owned')}</b> : tr('for_sale')}</p>
        </div>
      </div>

      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{err}</p>}

      {!owned && (
        <div className="space-y-4">
          <p className="flex items-baseline gap-2"><span className="text-sm text-navy-900/60">{tr('price')}:</span> <span className="font-display text-2xl font-bold text-amber-600">{plot.price}</span> <Coins size={16} className="text-amber-500" /></p>
          <button
            disabled={busy || state.coins < plot.price}
            onClick={() => act({ type: 'buy', plotId: plot.id })}
            className="w-full rounded-2xl bg-navy-900 py-3 font-bold text-white hover:bg-royal disabled:opacity-40"
            data-testid="buy-plot"
          >
            {tr('buy_land')}
          </button>
          {state.coins < plot.price && <p className="text-sm text-rose-700">{errText('not_enough_coins')}</p>}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-navy-900/45">{tr('available_buildings')}</p>
            <p className="mt-1 text-sm">{buildingsForZone(plot.zone).map((d) => d.levels[0][lang]).join(' · ')}</p>
          </div>
        </div>
      )}

      {owned && !b && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-navy-900/60">{tr('empty_plot')}</p>
          {buildingsForZone(plot.zone).map((d) => (
            <BuildingCard key={d.type} def={d} level={1} state={state} cost={d.costs[0]} busy={busy} compact actionLabel={tr('build_now')} onAction={() => act({ type: 'build', plotId: plot.id, building: d.type })} />
          ))}
        </div>
      )}

      {b && def && (
        <div className="space-y-4">
          <div className="relative flex items-end justify-center rounded-2xl bg-gradient-to-b from-sky/10 to-[#eef9e6]">
            <svg viewBox="0 0 160 150" className="h-48 w-full max-w-xs"><IsoBuilding type={b.type} level={b.level} cx={80} cy={125} scale={1.5} /></svg>
          </div>
          <div>
            <p className="font-display text-lg font-bold">{def.levels[b.level - 1][lang]}</p>
            <div className="mt-1 flex items-center gap-1.5" aria-label={`${tr('level')} ${b.level}/${MAX_LEVEL}`}>
              {Array.from({ length: MAX_LEVEL }, (_, i) => <span key={i} className={`h-2 w-8 rounded-full ${i < b.level ? 'bg-lime-dark' : 'bg-mist'}`} />)}
              <span className="ml-2 text-sm font-semibold text-navy-900/60">{tr('level')} {b.level}/{MAX_LEVEL}</span>
            </div>
            <div className="mt-2"><Effect def={def} level={b.level} /></div>
          </div>
          {b.level >= MAX_LEVEL ? (
            <p className="rounded-2xl bg-lime/25 p-3 text-sm font-bold">★ {tr('max_level')}</p>
          ) : (
            (() => {
              const rs = reqStatus(state, def.req[b.level])
              const cost = upgradeCost(state, b.type, b.level)
              return (
                <div className="space-y-3 rounded-2xl bg-mist p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    {def.levels[b.level - 1][lang]} <ArrowRight size={14} /> <span className="text-royal">{def.levels[b.level][lang]}</span>
                  </p>
                  <p className="flex items-baseline gap-2 text-sm">
                    {tr('cost')}: <b className="font-display text-lg text-amber-600">{cost}</b>
                    {state.upgradeDiscount && <span className="text-navy-900/40 line-through">{def.costs[b.level]}</span>}
                  </p>
                  {!rs.ok && (<><p className="text-xs font-bold text-navy-900/60">{tr('needs')}</p><ReqList state={state} req={def.req[b.level]} /></>)}
                  <button
                    disabled={busy || !rs.ok || state.coins < cost}
                    onClick={() => act({ type: 'upgrade', plotId: plot.id })}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-royal py-3 font-bold text-white hover:bg-royal-dark disabled:opacity-35"
                    data-testid="upgrade"
                  >
                    {rs.ok ? <ArrowUpCircle size={18} /> : <Lock size={18} />} {tr('upgrade')}
                  </button>
                  {rs.ok && state.coins < cost && <p className="text-sm text-rose-700">{errText('not_enough_coins')}</p>}
                </div>
              )
            })()
          )}
        </div>
      )}
    </section>
  )
}

function Catalog({ state }: { state: CityState }) {
  const { lang } = useI18n()
  const { tr } = useCity(false)
  return (
    <section className="rounded-3xl bg-white p-4 ring-1 ring-navy-900/5 sm:p-6">
      <h2 className="font-display text-xl font-bold">{tr('buildings')}</h2>
      <div className="mt-4 divide-y divide-navy-900/5">
        {BUILDINGS.map((d) => (
          <div key={d.type} className="grid gap-3 py-4 md:grid-cols-[200px_1fr]">
            <div>
              <p className="font-display font-bold" style={{ color: d.color === '#f8fafc' ? undefined : d.color }}>{d.levels[0][lang]}</p>
              <p className="mt-1 text-xs text-navy-900/60">{d.desc[lang]}</p>
              <div className="mt-1.5"><Effect def={d} level={1} /></div>
            </div>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {d.levels.map((name, i) => {
                const rs = reqStatus(state, d.req[i])
                return (
                  <div key={i} className="flex w-32 shrink-0 flex-col items-center rounded-2xl bg-mist p-2 text-center sm:w-36">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-navy-900/45">{tr('level')} {i + 1}</span>
                    <svg viewBox="0 0 120 105" className="h-20 w-full"><IsoBuilding type={d.type} level={i + 1} cx={60} cy={88} scale={0.8} /></svg>
                    <span className="line-clamp-2 min-h-8 text-xs font-semibold leading-tight">{name[lang]}</span>
                    <span className="mt-1 flex items-center gap-1 text-xs font-bold text-amber-600"><Coins size={12} /> {d.costs[i]}</span>
                    {!rs.ok && <Lock size={12} className="mt-1 text-navy-900/35" aria-label={tr('locked')} />}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
