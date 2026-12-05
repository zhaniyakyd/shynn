/**
 * Original isometric SVG art for My City (no external assets).
 * Every building type has its own silhouette and grows with its level.
 */
import type { ReactNode } from 'react'
import { PLOTS, ZONE_COLOR, type BuildingType } from '../../game/buildings'
import { getBuilding } from '../../game/buildings'
import type { CityState } from '../../game/engine'

export const TW = 132 // tile width
export const TH = 66 // tile height

type P = [number, number]
const pts = (a: P[]) => a.map((p) => p.join(',')).join(' ')

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)))
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/** An isometric box: footprint half-sizes (a, b) around (cx, cy), height h. */
function Box({ cx, cy, a, b, h, color, top, windows, winColor = '#e0f2fe' }: {
  cx: number; cy: number; a: number; b: number; h: number; color: string; top?: string; windows?: { rows: number; cols: number }; winColor?: string
}) {
  const L: P = [cx - a, cy], B: P = [cx, cy + b], R: P = [cx + a, cy], T: P = [cx, cy - b]
  const up = (p: P): P => [p[0], p[1] - h]
  const win: ReactNode[] = []
  if (windows) {
    const { rows, cols } = windows
    const face = (p0: P, p1: P, key: string) => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u0 = (c + 0.25) / cols, u1 = (c + 0.75) / cols
          const v0 = h * ((r + 0.3) / rows), v1 = h * ((r + 0.75) / rows)
          const q = (u: number, v: number): P => [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - v]
          win.push(<polygon key={`${key}${r}-${c}`} points={pts([q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)])} fill={winColor} opacity={0.9} />)
        }
      }
    }
    face(L, B, 'l')
    face(B, R, 'r')
  }
  return (
    <g>
      <polygon points={pts([L, B, up(B), up(L)])} fill={shade(color, -0.12)} />
      <polygon points={pts([B, R, up(R), up(B)])} fill={shade(color, -0.3)} />
      <polygon points={pts([up(L), up(B), up(R), up(T)])} fill={top ?? shade(color, 0.15)} />
      {win}
    </g>
  )
}

/** Gable roof over a box top at height h. */
function Gable({ cx, cy, a, b, h, rh, color }: { cx: number; cy: number; a: number; b: number; h: number; rh: number; color: string }) {
  const y = cy - h
  const L: P = [cx - a, y], B: P = [cx, y + b], R: P = [cx + a, y], T: P = [cx, y - b]
  const mid1: P = [(L[0] + B[0]) / 2, (L[1] + B[1]) / 2 - rh]
  const mid2: P = [(T[0] + R[0]) / 2, (T[1] + R[1]) / 2 - rh]
  return (
    <g>
      <polygon points={pts([L, B, mid1])} fill={shade(color, -0.05)} />
      <polygon points={pts([B, R, mid2, mid1])} fill={shade(color, -0.25)} />
      <polygon points={pts([L, mid1, mid2, T])} fill={shade(color, 0.12)} />
    </g>
  )
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g>
      <rect x={x - 1.5 * s} y={y - 8 * s} width={3 * s} height={8 * s} fill="#7c4a1e" />
      <ellipse cx={x} cy={y - 14 * s} rx={8 * s} ry={9 * s} fill="#22c55e" />
      <ellipse cx={x - 2.5 * s} cy={y - 16 * s} rx={4 * s} ry={4 * s} fill="#4ade80" />
    </g>
  )
}

function Flag({ x, y, color = '#38bdf8' }: { x: number; y: number; color?: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - 22} stroke="#334155" strokeWidth={1.5} />
      <polygon points={pts([[x, y - 22], [x + 12, y - 19], [x, y - 15]])} fill={color} />
    </g>
  )
}

/** A building drawn with its ground point at (cx, cy). */
export function IsoBuilding({ type, level, cx, cy, scale = 1 }: { type: BuildingType; level: number; cx: number; cy: number; scale?: number }) {
  const def = getBuilding(type)!
  const a = TW * 0.3 * scale, b = TH * 0.3 * scale
  const f = 11 * scale // floor height
  const c = def.color
  const lv = Math.max(1, Math.min(4, level))
  switch (type) {
    case 'park': {
      const trees: P[] = [[-a * 0.6, 0], [a * 0.6, 0], [0, -b * 0.6], [0, b * 0.6], [-a * 0.3, b * 0.3]].map(([x, y]) => [cx + x, cy + y]) as P[]
      return (
        <g>
          <polygon points={pts([[cx - a, cy], [cx, cy + b], [cx + a, cy], [cx, cy - b]])} fill="#86efac" />
          <path d={`M${cx - a * 0.8},${cy} L${cx + a * 0.8},${cy}`} stroke="#fde68a" strokeWidth={3 * scale} />
          {lv >= 3 && (
            <g>
              <ellipse cx={cx} cy={cy} rx={9 * scale} ry={4.5 * scale} fill="#38bdf8" />
              <ellipse cx={cx} cy={cy - 3 * scale} rx={3 * scale} ry={1.5 * scale} fill="#e0f2fe" />
            </g>
          )}
          {trees.slice(0, lv + 1).map(([x, y], i) => <Tree key={i} x={x} y={y} s={0.85 * scale + lv * 0.05} />)}
          {lv >= 4 && <Box cx={cx + a * 0.55} cy={cy - b * 0.55} a={a * 0.25} b={b * 0.25} h={f * 1.3} color="#e0f2fe" top="#bae6fd" />}
        </g>
      )
    }
    case 'residential': {
      const h = f * (1.5 + lv)
      return (
        <g>
          <Box cx={cx - (lv >= 3 ? a * 0.3 : 0)} cy={cy - (lv >= 3 ? b * 0.2 : 0)} a={a * (lv >= 3 ? 0.6 : 0.85)} b={b * (lv >= 3 ? 0.6 : 0.85)} h={h} color={c} windows={{ rows: Math.round(h / f), cols: 2 }} />
          {lv >= 3 && <Box cx={cx + a * 0.4} cy={cy + b * 0.3} a={a * 0.5} b={b * 0.5} h={h * (lv >= 4 ? 1.35 : 0.8)} color={shade(c, 0.2)} windows={{ rows: Math.round((h * (lv >= 4 ? 1.35 : 0.8)) / f), cols: 2 }} />}
          {lv < 3 && <Gable cx={cx} cy={cy} a={a * 0.85} b={b * 0.85} h={h} rh={10 * scale} color={def.roof} />}
        </g>
      )
    }
    case 'school':
    case 'library': {
      const h = f * (1.3 + lv * 0.6)
      const ww = lv >= 2 ? 1 : 0.8
      return (
        <g>
          <Box cx={cx} cy={cy} a={a * ww} b={b * ww} h={h} color={c} windows={{ rows: Math.max(1, Math.round(h / f)), cols: 3 }} winColor="#fef9c3" />
          <Gable cx={cx} cy={cy} a={a * ww} b={b * ww} h={h} rh={(8 + lv * 2) * scale} color={def.roof} />
          {type === 'school' && <circle cx={cx + a * 0.45} cy={cy - h + b * 0.1} r={4 * scale} fill="#fff" stroke="#0d1233" strokeWidth={0.8} />}
          {type === 'school' && lv >= 3 && <Flag x={cx} y={cy - h - 12 * scale} color="#c6f432" />}
          {type === 'library' && lv >= 3 && <Box cx={cx - a * 0.7} cy={cy + b * 0.2} a={a * 0.3} b={b * 0.3} h={h * 0.7} color={shade(c, 0.25)} />}
        </g>
      )
    }
    case 'university': {
      const h = f * (1.8 + lv * 0.7)
      return (
        <g>
          <Box cx={cx} cy={cy} a={a} b={b} h={h} color="#ede9fe" windows={{ rows: Math.round(h / f), cols: 3 }} winColor={c} />
          {[0.15, 0.4, 0.65, 0.9].map((u, i) => {
            const x = cx - a + a * u, y = cy + b * u
            return <rect key={i} x={x - 1.5} y={y - h * 0.55} width={3} height={h * 0.55} fill="#fff" opacity={0.9} />
          })}
          {lv >= 3 ? (
            <g>
              <ellipse cx={cx} cy={cy - h - 2} rx={a * 0.45} ry={b * 0.45} fill={shade(c, -0.2)} />
              <path d={`M${cx - a * 0.45},${cy - h - 2} A${a * 0.45},${a * 0.45} 0 0 1 ${cx + a * 0.45},${cy - h - 2}`} fill={c} />
              <Flag x={cx} y={cy - h - 2 - a * 0.45} color="#c6f432" />
            </g>
          ) : (
            <Gable cx={cx} cy={cy} a={a} b={b} h={h} rh={10 * scale} color={def.roof} />
          )}
        </g>
      )
    }
    case 'hospital': {
      const h = f * (1.5 + lv * 0.8)
      return (
        <g>
          <Box cx={cx} cy={cy} a={a * 0.9} b={b * 0.9} h={h} color="#f8fafc" top="#e2e8f0" windows={{ rows: Math.round(h / f), cols: 3 }} winColor="#7dd3fc" />
          {lv >= 2 && <Box cx={cx - a * 0.65} cy={cy + b * 0.25} a={a * 0.35} b={b * 0.35} h={h * 0.55} color="#e0f2fe" />}
          <g transform={`translate(${cx},${cy - h - 1})`}>
            <rect x={-7 * scale} y={-2.5 * scale} width={14 * scale} height={5 * scale} fill="#ef4444" />
            <rect x={-2.5 * scale} y={-7 * scale} width={5 * scale} height={14 * scale} fill="#ef4444" />
          </g>
        </g>
      )
    }
    case 'youth': {
      const h = f * (1.4 + lv * 0.6)
      return (
        <g>
          <Box cx={cx} cy={cy} a={a * 0.9} b={b * 0.9} h={h} color={c} windows={{ rows: Math.max(1, Math.round(h / f)), cols: 2 }} winColor="#fdf2f8" />
          {lv >= 2 && <circle cx={cx} cy={cy - h - 6 * scale} r={5 * scale} fill="#c6f432" />}
          {lv >= 3 && <Box cx={cx + a * 0.65} cy={cy + b * 0.3} a={a * 0.3} b={b * 0.3} h={h * 0.6} color="#a78bfa" />}
          {lv >= 4 && <Tree x={cx - a * 0.8} y={cy + b * 0.2} s={0.8 * scale} />}
        </g>
      )
    }
    case 'legal': {
      const h = f * (1.6 + lv * 0.75)
      return (
        <g>
          <Box cx={cx} cy={cy} a={a * 0.85} b={b * 0.85} h={h} color={c} windows={{ rows: Math.round(h / f), cols: 2 }} />
          {/* scales of justice emblem */}
          <g transform={`translate(${cx},${cy - h - 10 * scale}) scale(${scale})`} stroke="#c6f432" strokeWidth={1.6} fill="none">
            <line x1={0} y1={-8} x2={0} y2={6} />
            <line x1={-8} y1={-5} x2={8} y2={-5} />
            <path d="M-8,-5 L-11,1 L-5,1 Z M8,-5 L5,1 L11,1 Z" fill="#c6f432" />
          </g>
          {lv >= 3 && <Box cx={cx - a * 0.7} cy={cy + b * 0.25} a={a * 0.3} b={b * 0.3} h={h * 0.5} color={shade(c, 0.3)} />}
        </g>
      )
    }
    case 'government': {
      const h = f * (1.6 + lv * 0.7)
      return (
        <g>
          <Box cx={cx} cy={cy} a={a} b={b} h={h} color="#e2e8f0" top="#cbd5e1" windows={{ rows: Math.round(h / f), cols: 3 }} winColor="#64748b" />
          {[0.2, 0.45, 0.7].map((u, i) => {
            const x = cx + a * u, y = cy + b - b * u
            return <rect key={i} x={x - 1.5} y={y - h * 0.6} width={3} height={h * 0.6} fill="#fff" />
          })}
          {lv >= 4 ? (
            <g>
              <path d={`M${cx - a * 0.4},${cy - h} A${a * 0.4},${a * 0.4} 0 0 1 ${cx + a * 0.4},${cy - h}`} fill="#38bdf8" />
              <Flag x={cx} y={cy - h - a * 0.4} />
            </g>
          ) : (
            <Flag x={cx} y={cy - h} />
          )}
        </g>
      )
    }
  }
}

/** The full isometric city map: plots on a street grid. */
export function CityMap({ state, selected, onSelect, compact, labels }: {
  state: CityState
  selected?: string | null
  onSelect?: (plotId: string) => void
  compact?: boolean
  /** accessible names for plots (plot id → name) */
  labels?: Record<string, string>
}) {
  const rows = 3, cols = 4
  const ox = rows * (TW / 2) + 20
  const oy = 115
  const width = (rows + cols) * (TW / 2) + 40
  const height = (rows + cols) * (TH / 2) + oy - 4
  const pos = (r: number, c: number): P => [ox + (c - r) * (TW / 2), oy + (c + r) * (TH / 2)]
  const corner = (r: number, c: number): P => { const [x, y] = pos(r, c); return [x, y - TH / 2] }
  const sorted = [...PLOTS].sort((p, q) => p.row + p.col - (q.row + q.col) || p.col - q.col)
  const T = corner(0, 0), R = corner(0, cols), B = corner(rows, cols), L = corner(rows, 0)
  const lanes: [P, P][] = [
    ...Array.from({ length: rows - 1 }, (_, i) => [corner(i + 1, 0), corner(i + 1, cols)] as [P, P]),
    ...Array.from({ length: cols - 1 }, (_, i) => [corner(0, i + 1), corner(rows, i + 1)] as [P, P]),
  ]
  const curb = 5
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full select-none" role={onSelect ? 'group' : 'img'} aria-label="City map">
      {/* ground: asphalt slab with earth sides */}
      <polygon points={pts([L, B, [B[0], B[1] + 16], [L[0], L[1] + 16]])} fill="#65a30d" />
      <polygon points={pts([B, R, [R[0], R[1] + 16], [B[0], B[1] + 16]])} fill="#4d7c0f" />
      <polygon points={pts([L, B, [B[0], B[1] + 5], [L[0], L[1] + 5]])} fill="#334155" />
      <polygon points={pts([B, R, [R[0], R[1] + 5], [B[0], B[1] + 5]])} fill="#1e293b" />
      <polygon points={pts([T, R, B, L])} fill="#475569" />
      {/* lane markings */}
      {lanes.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fde68a" strokeWidth={1.6} strokeDasharray="7 7" opacity={0.85} />
      ))}
      {sorted.map((p) => {
        const [x, y] = pos(p.row, p.col)
        const owned = state.plots[p.id]
        const sel = selected === p.id
        const k = 0.8
        const top: P[] = [[x, y - (TH / 2) * k - curb], [x + (TW / 2) * k, y - curb], [x, y + (TH / 2) * k - curb], [x - (TW / 2) * k, y - curb]]
        const base = top.map(([px, py]) => [px, py + curb] as P)
        const fill = owned ? ZONE_COLOR[p.zone] : '#e2e8f0'
        const cy = y - curb
        const act = onSelect ? () => onSelect(p.id) : undefined
        return (
          <g
            key={p.id}
            onClick={act}
            onKeyDown={act ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act() } } : undefined}
            tabIndex={act ? 0 : undefined}
            className={act ? 'iso-tile cursor-pointer outline-none' : undefined}
            role={act ? 'button' : undefined}
            aria-label={act ? labels?.[p.id] ?? p.id : undefined}
            aria-pressed={act ? sel : undefined}
            data-plot={p.id}
          >
            {/* curb */}
            <polygon points={pts([base[3], base[2], top[2], top[3]])} fill="#cbd5e1" />
            <polygon points={pts([base[2], base[1], top[1], top[2]])} fill="#94a3b8" />
            <polygon points={pts(top)} fill={fill} stroke={sel ? '#6d3df5' : '#ffffff'} strokeWidth={sel ? 4 : 1.2} strokeDasharray={owned || sel ? undefined : '5 4'} />
            {sel && <polygon points={pts(top)} fill="#6d3df5" opacity={0.12} />}
            {!owned && !compact && (
              <g>
                <rect x={x - 20} y={cy - 9} width={40} height={18} rx={9} fill="#fff" stroke="#f59e0b" strokeWidth={1.5} />
                <circle cx={x - 11} cy={cy} r={4.5} fill="#f59e0b" />
                <text x={x + 4} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#b45309">{p.price}</text>
              </g>
            )}
            {!owned && compact && <Tree x={x} y={cy + 6} s={0.7} />}
            {owned && !owned.b && (
              <g>
                <polygon points={pts([[x, cy - 14], [x + 28, cy], [x, cy + 14], [x - 28, cy]])} fill="#d6a16b" />
                <polygon points={pts([[x - 4, cy - 2], [x, cy - 12], [x + 4, cy - 2]])} fill="#f97316" />
                <polygon points={pts([[x + 10, cy + 3], [x + 14, cy - 7], [x + 18, cy + 3]])} fill="#f97316" />
              </g>
            )}
            {owned?.b && <IsoBuilding type={owned.b.type} level={owned.b.level} cx={x} cy={cy + 8} scale={1.3} />}
            {owned?.b && !compact && (
              <g>
                <circle cx={x + TW * 0.3} cy={cy + 8} r={9} fill="#0d1233" />
                <text x={x + TW * 0.3} y={cy + 11.5} textAnchor="middle" fontSize={10} fontWeight={800} fill="#c6f432">{owned.b.level}</text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Sky + drifting clouds around a map. */
export function CityScene({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#dbeafe] via-[#eef6ff] to-[#ecfccb] ${className}`}>
      <div className="pointer-events-none absolute inset-x-0 top-3 h-16" aria-hidden="true">
        <Cloud className="cloud absolute left-0 top-0 w-24 opacity-90" />
        <Cloud className="cloud cloud-slow absolute left-0 top-8 w-16 opacity-70" />
      </div>
      <div className="relative">{children}</div>
    </div>
  )
}

function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 40" className={className}>
      <ellipse cx="30" cy="26" rx="22" ry="12" fill="#fff" />
      <ellipse cx="52" cy="18" rx="22" ry="16" fill="#fff" />
      <ellipse cx="74" cy="26" rx="20" ry="11" fill="#fff" />
    </svg>
  )
}
