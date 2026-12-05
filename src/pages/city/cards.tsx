import type { ReactNode } from 'react'
import { Coins, Hammer, Lock, MapPin, ShieldCheck, Star } from 'lucide-react'
import { getBuilding, MAX_LEVEL, ZONE_COLOR, ZONE_LABEL, type BuildingDef, type PlotDef } from '../../game/buildings'
import { reqStatus, type CityState } from '../../game/engine'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'
import { IsoBuilding } from './Iso'
import { ReqList } from './parts'

export function LevelPips({ level, max = MAX_LEVEL, size = 'md' }: { level: number; max?: number; size?: 'sm' | 'md' }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${level}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`rounded-full ${size === 'sm' ? 'h-1.5 w-4' : 'h-2 w-7'} ${i < level ? 'bg-lime-dark' : 'bg-navy-900/10'}`} />
      ))}
    </span>
  )
}

export function EffectChips({ def, level }: { def: BuildingDef; level: number }) {
  const { tr } = useCity(false)
  const e = def.perLevel
  return (
    <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
      {e.stability > 0 && <span className="flex items-center gap-1 rounded-full bg-lime/25 px-2 py-0.5 text-lime-dark"><ShieldCheck size={12} /> +{e.stability * level}% {tr('effect_stab')}</span>}
      {e.xpBonus > 0 && <span className="flex items-center gap-1 rounded-full bg-royal/10 px-2 py-0.5 text-royal"><Star size={12} /> +{e.xpBonus * level}% {tr('effect_xp')}</span>}
      {e.coinBonus > 0 && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-700"><Coins size={12} /> +{e.coinBonus * level}% {tr('effect_coin')}</span>}
    </span>
  )
}

/** A territory (plot) as a card: zone, price or owner status, building on it. */
export function TerritoryCard({ plot, state, selected, onClick, action }: {
  plot: PlotDef
  state: CityState
  selected?: boolean
  onClick?: () => void
  action?: ReactNode
}) {
  const { lang } = useI18n()
  const { tr } = useCity(false)
  const owned = state.plots[plot.id]
  const b = owned?.b
  const def = b ? getBuilding(b.type) : null
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      onClick={onClick}
      aria-pressed={onClick ? !!selected : undefined}
      data-territory={plot.id}
      className={`group relative flex w-full flex-col overflow-hidden rounded-2xl bg-white text-left ring-1 transition ${selected ? 'ring-2 ring-royal' : 'ring-navy-900/8 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(13,18,51,.35)]'}`}
    >
      <span className="relative flex h-24 items-end justify-center overflow-hidden" style={{ background: `linear-gradient(180deg, #f8fafc, ${ZONE_COLOR[plot.zone]})` }}>
        <svg viewBox="0 0 120 90" className="h-24 w-28" aria-hidden="true">
          <polygon points="60,44 104,64 60,84 16,64" fill={owned ? '#ffffff' : '#e2e8f0'} opacity={0.8} />
          {b ? (
            <IsoBuilding type={b.type} level={b.level} cx={60} cy={66} scale={0.85} />
          ) : owned ? (
            <g><polygon points="60,54 84,62 60,70 36,62" fill="#d6a16b" /><polygon points="57,62 60,52 63,62" fill="#f97316" /></g>
          ) : (
            <g>
              <line x1="60" y1="64" x2="60" y2="40" stroke="#64748b" strokeWidth="2" />
              <rect x="44" y="30" width="32" height="14" rx="4" fill="#fff" stroke="#f59e0b" />
              <circle cx="51" cy="37" r="3.5" fill="#f59e0b" />
            </g>
          )}
        </svg>
        <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${owned ? 'bg-navy-900 text-lime' : 'bg-white text-amber-700 ring-1 ring-amber-300'}`}>
          {owned ? tr('owned') : tr('for_sale')}
        </span>
        {b && <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold">{tr('level')} {b.level}</span>}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-navy-900/55">
          <MapPin size={12} /> {ZONE_LABEL[plot.zone][lang]}
        </span>
        <span className="font-display text-sm font-bold leading-snug">{plot.name[lang]}</span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs">
          {owned ? (
            <span className="truncate font-semibold text-navy-900/70">{def ? def.levels[b!.level - 1][lang] : tr('empty')}</span>
          ) : (
            <span className="flex items-center gap-1 font-bold text-amber-600"><Coins size={13} /> {plot.price}</span>
          )}
          {b && <LevelPips level={b.level} size="sm" />}
        </span>
        {action}
      </span>
    </Tag>
  )
}

/** A building type at a given level: preview, effects, cost and requirements. */
export function BuildingCard({ def, level, state, cost, onAction, actionLabel, busy, compact }: {
  def: BuildingDef
  level: number
  state: CityState
  cost: number
  onAction?: () => void
  actionLabel?: string
  busy?: boolean
  compact?: boolean
}) {
  const { lang } = useI18n()
  const req = def.req[level - 1]
  const rs = reqStatus(state, req)
  const affordable = state.coins >= cost
  return (
    <div className={`flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-navy-900/8 ${!rs.ok ? 'bg-mist/60' : ''}`} data-building={def.type}>
      <span className="relative flex h-24 w-24 shrink-0 items-end justify-center overflow-hidden rounded-xl" style={{ background: `linear-gradient(180deg, #f8fafc, ${def.color}22)` }}>
        <svg viewBox="0 0 100 95" className={`h-24 w-24 ${!rs.ok ? 'opacity-50 grayscale' : ''}`} aria-hidden="true">
          <IsoBuilding type={def.type} level={level} cx={50} cy={78} scale={0.75} />
        </svg>
        {!rs.ok && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-white"><Lock size={12} /></span>}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-sm font-bold leading-tight">{def.levels[level - 1][lang]}</p>
          <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-amber-600"><Coins size={14} /> {cost}</span>
        </div>
        <LevelPips level={level} size="sm" />
        {!compact && <p className="text-xs text-navy-900/60">{def.desc[lang]}</p>}
        <EffectChips def={def} level={level} />
        {!rs.ok && <ReqList state={state} req={req} />}
        {onAction && (
          <button
            disabled={busy || !rs.ok || !affordable}
            onClick={onAction}
            className="mt-1 flex items-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-royal disabled:opacity-35"
          >
            {rs.ok ? <Hammer size={14} /> : <Lock size={14} />} {actionLabel}
          </button>
        )}
        {onAction && rs.ok && !affordable && <p className="text-[11px] font-semibold text-rose-600">−{cost - state.coins} <Coins size={11} className="inline" /></p>}
      </div>
    </div>
  )
}
