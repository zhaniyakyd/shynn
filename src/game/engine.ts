/**
 * My City game engine — a pure state machine.
 * It is executed ON THE SERVER (api/city.ts). The browser only sends intents and renders the result,
 * so coins, XP, dice and ownership can't be changed from the frontend.
 */
import { lessons, getLesson } from '../data/lessons'
import { BOARD, EVENTS } from './board'
import { BUILDINGS, MAX_LEVEL, PLOTS, getBuilding, getPlot, type BuildingType, type Requirement } from './buildings'
import { CHALLENGES, getChallenge, type ChallengeTopic } from './challenges'
import * as C from './config'

export type Pending =
  | { kind: 'land'; plotId: string; price: number }
  | { kind: 'challenge'; challengeId: string }
  | { kind: 'learning'; lessonId: string; q: number }

export type LogEntry = { at: string; k: string; coins?: number; xp?: number; ref?: string }

export type CityState = {
  v: 1
  id: string
  cityName: string
  mayor: string
  createdAt: string
  updatedAt: string
  coins: number
  xp: number
  moves: number
  movesDay: string
  stabilityBase: number
  pos: number
  laps: number
  plots: Record<string, { b?: { type: BuildingType; level: number } }>
  pending: Pending | null
  upgradeDiscount: boolean
  /** Idempotency keys of granted rewards → time. A key is granted at most once. */
  claimed: Record<string, string>
  quiz: Record<string, { best: number; total: number; passed: boolean; at: string }>
  ch: Record<string, { solved: boolean; attempts: number; firstTry: boolean }>
  lectureOpen: Record<string, string>
  focus: { startedAt: string; minutes: number } | null
  /** Days (Astana time) with at least one learning activity, newest last. */
  days: string[]
  week: Record<string, number>
  /** Lessons suggested after a wrong Legal Challenge answer. Cleared when the quiz is passed. */
  missions: string[]
  lastRoll: [number, number] | null
  log: LogEntry[]
}

export type Action =
  | { type: 'get' }
  | { type: 'rename'; cityName: string; mayor: string }
  | { type: 'roll' }
  | { type: 'skip' }
  | { type: 'buy'; plotId: string }
  | { type: 'build'; plotId: string; building: string }
  | { type: 'upgrade'; plotId: string }
  | { type: 'answerChallenge'; challengeId: string; option: number }
  | { type: 'answerLearning'; option: number }
  | { type: 'quiz'; lessonId: string; answers: number[] }
  | { type: 'lectureOpen'; lessonId: string }
  | { type: 'lectureDone'; lessonId: string }
  | { type: 'focusStart'; minutes: number }
  | { type: 'focusDone' }

export type Granted = { key: string; k: string; coins: number; xp: number; moves: number; stability: number }

export type Result = {
  granted: Granted[]
  roll?: { dice: [number, number]; from: number; to: number; passedStart: boolean; bonus?: number; eventId?: string }
  quiz?: { score: number; total: number; passed: boolean }
  answer?: { correct: boolean; option: number; correctOption: number; feedback: string; principle?: string; firstSolve: boolean; stabilityLost: number; mission?: string }
  lecture?: { secondsLeft: number }
  focus?: { rewarded: boolean; reason?: string }
}

export class GameError extends Error {
  code: string
  detail?: Record<string, unknown>
  constructor(code: string, detail?: Record<string, unknown>) {
    super(code)
    this.code = code
    this.detail = detail
  }
}

export type Ctx = { now: Date; rng: () => number }

// ───────── time helpers (Astana, UTC+5) ─────────
const TZ_MS = 5 * 3600_000
export const dayKey = (d: Date) => new Date(d.getTime() + TZ_MS).toISOString().slice(0, 10)
export function weekKey(d: Date) {
  const t = new Date(d.getTime() + TZ_MS)
  const date = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()))
  const dow = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dow)
  const y0 = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const wk = Math.ceil(((date.getTime() - y0.getTime()) / 86400_000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`
}
const prevDay = (day: string) => new Date(Date.parse(day + 'T00:00:00Z') - 86400_000).toISOString().slice(0, 10)

// ───────── creation / normalisation ─────────
export function newCity(id: string, now: Date): CityState {
  const iso = now.toISOString()
  return {
    v: 1,
    id,
    cityName: 'Жаңа қала',
    mayor: `Әкім-${id.slice(0, 4).toUpperCase()}`,
    createdAt: iso,
    updatedAt: iso,
    coins: C.START_COINS,
    xp: 0,
    moves: C.START_MOVES,
    movesDay: dayKey(now),
    stabilityBase: C.STABILITY_START,
    pos: 0,
    laps: 0,
    plots: {},
    pending: null,
    upgradeDiscount: false,
    claimed: {},
    quiz: {},
    ch: {},
    lectureOpen: {},
    focus: null,
    days: [],
    week: {},
    missions: [],
    lastRoll: null,
    log: [],
  }
}

/** Fill fields missing in older saved states. */
export function normalize(raw: Partial<CityState> & { id: string }, now: Date): CityState {
  return { ...newCity(raw.id, now), ...raw, v: 1 }
}

// ───────── derived stats ─────────
export function effects(s: CityState) {
  let stability = 0, xpBonus = 0, coinBonus = 0, levels = 0, count = 0
  for (const p of Object.values(s.plots)) {
    if (!p.b) continue
    const def = getBuilding(p.b.type)
    if (!def) continue
    count++
    levels += p.b.level
    stability += def.perLevel.stability * p.b.level
    xpBonus += def.perLevel.xpBonus * p.b.level
    coinBonus += def.perLevel.coinBonus * p.b.level
  }
  return { stability, xpBonus: Math.min(60, xpBonus), coinBonus: Math.min(50, coinBonus), levels, count }
}

export const xpForLevel = (n: number) => 50 * n * (n - 1)
export function levelFromXp(xp: number) {
  let n = 1
  while (xp >= xpForLevel(n + 1)) n++
  return n
}

export const passedLessons = (s: CityState) => Object.entries(s.quiz).filter(([, q]) => q.passed).map(([id]) => id)
export const solvedChallenges = (s: CityState) => Object.entries(s.ch).filter(([, c]) => c.solved).map(([id]) => id)

export function streak(s: CityState, now: Date) {
  const set = new Set(s.days)
  let d = dayKey(now)
  if (!set.has(d)) d = prevDay(d) // streak still alive if today not yet active
  let n = 0
  while (set.has(d)) {
    n++
    d = prevDay(d)
  }
  return n
}

export const ACHIEVEMENTS = [
  'first-plot', 'first-building', 'builder-5', 'max-level', 'first-challenge', 'challenges-5',
  'all-topics', 'quiz-5', 'all-lessons', 'literacy-50', 'streak-3', 'stability-90',
] as const
export type AchievementId = (typeof ACHIEVEMENTS)[number]

export function derive(s: CityState, now = new Date()) {
  const e = effects(s)
  const passed = passedLessons(s)
  const solved = solvedChallenges(s)
  const lessonPart = lessons.reduce((a, l) => {
    const q = s.quiz[l.id]
    return a + (q ? q.best / Math.max(1, q.total) : 0)
  }, 0) / lessons.length
  const literacy = Math.round(100 * (0.6 * lessonPart + 0.4 * (solved.length / CHALLENGES.length)))
  const stability = Math.max(0, Math.min(100, s.stabilityBase + e.stability))
  const level = levelFromXp(s.xp)
  const plots = Object.keys(s.plots).length
  const devPoints = e.levels * 10 + plots * 5
  const devLevel = Math.floor(Math.sqrt(devPoints / 20)) + 1
  const topics = new Set(solved.map((id) => getChallenge(id)?.topic))
  const st = streak(s, now)
  const ach: Record<AchievementId, boolean> = {
    'first-plot': plots >= 1,
    'first-building': e.count >= 1,
    'builder-5': e.count >= 5,
    'max-level': Object.values(s.plots).some((p) => (p.b?.level ?? 0) >= MAX_LEVEL),
    'first-challenge': solved.length >= 1,
    'challenges-5': solved.length >= 5,
    'all-topics': (Object.keys({ consumer: 1, digital: 1, pdata: 1, labor: 1, minors: 1, civil: 1, responsibility: 1 } satisfies Record<ChallengeTopic, 1>)).every((t) => topics.has(t as ChallengeTopic)),
    'quiz-5': passed.length >= 5,
    'all-lessons': passed.length >= lessons.length,
    'literacy-50': literacy >= 50,
    'streak-3': st >= 3,
    'stability-90': stability >= 90,
  }
  const achievements = ACHIEVEMENTS.filter((a) => ach[a])
  // Overall score deliberately ignores coins.
  const score = e.levels * 20 + plots * 10 + literacy * 5 + solved.length * 15 + level * 10 + achievements.length * 25
  return {
    level,
    xpLevelStart: xpForLevel(level),
    xpNext: xpForLevel(level + 1),
    plots,
    buildings: e.count,
    buildingLevels: e.levels,
    devLevel,
    stability,
    literacy,
    xpBonus: e.xpBonus,
    coinBonus: e.coinBonus,
    lessonsPassed: passed.length,
    challengesSolved: solved.length,
    streak: st,
    achievements,
    score,
  }
}
export type Derived = ReturnType<typeof derive>

export function summary(s: CityState, now = new Date()) {
  const d = derive(s, now)
  return {
    id: s.id,
    cityName: s.cityName,
    mayor: s.mayor,
    level: d.level,
    devLevel: d.devLevel,
    development: d.buildingLevels * 10 + d.plots * 5,
    literacy: d.literacy,
    lessons: d.lessonsPassed,
    challenges: d.challengesSolved,
    achievements: d.achievements.length,
    buildings: d.buildings,
    score: d.score,
    updatedAt: s.updatedAt,
  }
}
export type Summary = ReturnType<typeof summary>

// ───────── requirements ─────────
export function reqStatus(s: CityState, req: Requirement) {
  const passed = new Set(passedLessons(s))
  const missingLessons = (req.lessons ?? []).filter((l) => !passed.has(l))
  const solved = solvedChallenges(s).length
  const lessonsOk = missingLessons.length === 0
  const anyOk = !req.anyLessons || passed.size >= req.anyLessons
  const chOk = !req.challenges || solved >= req.challenges
  return {
    ok: lessonsOk && anyOk && chOk,
    missingLessons,
    anyLessons: req.anyLessons ? { have: passed.size, need: req.anyLessons } : null,
    challenges: req.challenges ? { have: solved, need: req.challenges } : null,
  }
}

export function upgradeCost(s: CityState, type: BuildingType, currentLevel: number) {
  const def = getBuilding(type)!
  const base = def.costs[currentLevel]
  return s.upgradeDiscount ? Math.round(base * (1 - C.UPGRADE_CELL_DISCOUNT)) : base
}

// ───────── reducer ─────────
function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T
}
const LEARNING_KINDS = new Set(['lecture', 'quizPass', 'quizPerfect', 'challenge', 'learningCell', 'focus'])

export function apply(prev: CityState, action: Action, ctx: Ctx): { state: CityState; result: Result } {
  const s = clone(prev)
  const result: Result = { granted: [] }
  const now = ctx.now
  const iso = now.toISOString()
  const today = dayKey(now)

  // daily free rolls
  if (s.movesDay !== today) {
    s.moves = Math.max(s.moves, C.DAILY_FREE_MOVES)
    s.movesDay = today
  }

  const log = (k: string, extra: Omit<LogEntry, 'at' | 'k'> = {}) => {
    s.log = [{ at: iso, k, ...extra }, ...s.log].slice(0, 25)
  }

  const grant = (key: string | null, k: keyof typeof C.REWARDS, ref?: string): Granted | null => {
    if (key && s.claimed[key]) return null
    const r: C.Reward = C.REWARDS[k]
    const e = effects(s)
    const learning = LEARNING_KINDS.has(k)
    const coins = learning ? Math.round(r.coins * (1 + e.coinBonus / 100)) : r.coins
    const xp = Math.round(r.xp * (1 + e.xpBonus / 100))
    const moves = r.moves ?? 0
    const stability = r.stability ?? 0
    s.coins += coins
    s.xp += xp
    s.moves = Math.min(C.MAX_MOVES, s.moves + moves)
    s.stabilityBase = Math.min(100, s.stabilityBase + stability)
    if (key) s.claimed[key] = iso
    const g: Granted = { key: key ?? k, k, coins, xp, moves, stability }
    result.granted.push(g)
    log(k, { coins, xp, ref })
    if (learning) learningActivity()
    return g
  }

  // weekly goal + streak bookkeeping
  const learningActivity = () => {
    const wk = weekKey(now)
    s.week[wk] = (s.week[wk] ?? 0) + 1
    const firstToday = !s.days.includes(today)
    if (firstToday) s.days = [...s.days, today].slice(-60)
    if (s.week[wk] >= C.WEEKLY_GOAL_ACTIVITIES) grant(`week:${wk}`, 'weeklyGoal')
    if (firstToday && streak(s, now) >= C.STREAK_MIN_DAYS) grant(`streak:${today}`, 'streak')
  }

  const spend = (n: number) => {
    if (s.coins < n) throw new GameError('not_enough_coins', { need: n, have: s.coins })
    s.coins -= n
  }

  const pick = <T,>(arr: T[]): T => arr[Math.floor(ctx.rng() * arr.length) % arr.length]

  const pickChallenge = (topic?: string) => {
    const pool = CHALLENGES.filter((c) => !topic || c.topic === topic)
    const fresh = pool.filter((c) => !s.ch[c.id]?.solved)
    return pick(fresh.length ? fresh : pool).id
  }

  switch (action.type) {
    case 'get':
      break

    case 'rename': {
      // eslint-disable-next-line no-control-regex -- strip control chars on purpose
      const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, C.NAME_MAX) : '')
      const cityName = clean(action.cityName)
      const mayor = clean(action.mayor)
      if (!cityName || !mayor) throw new GameError('bad_name')
      s.cityName = cityName
      s.mayor = mayor
      break
    }

    case 'roll': {
      if (s.pending) throw new GameError('pending_action')
      if (s.moves < 1) throw new GameError('no_moves')
      s.moves -= 1
      const d1 = 1 + Math.floor(ctx.rng() * 6)
      const d2 = 1 + Math.floor(ctx.rng() * 6)
      const from = s.pos
      const raw = from + d1 + d2
      const passedStart = raw >= BOARD.length
      s.pos = raw % BOARD.length
      s.lastRoll = [d1, d2]
      const roll: NonNullable<Result['roll']> = { dice: [d1, d2], from, to: s.pos, passedStart }
      result.roll = roll
      log('roll', { ref: `${d1}+${d2}` })
      if (passedStart) {
        s.laps += 1
        grant(null, 'passStart')
      }
      const cell = BOARD[s.pos]
      switch (cell.type) {
        case 'land': {
          const plot = getPlot(cell.plotId!)!
          if (!s.plots[plot.id]) s.pending = { kind: 'land', plotId: plot.id, price: Math.round(plot.price * (1 - C.LAND_CELL_DISCOUNT)) }
          break
        }
        case 'bonus': {
          const [lo, hi] = C.BONUS_RANGE
          const n = lo + Math.floor(ctx.rng() * (hi - lo + 1))
          s.coins += n
          roll.bonus = n
          log('bonus', { coins: n })
          break
        }
        case 'challenge':
          s.pending = { kind: 'challenge', challengeId: pickChallenge() }
          break
        case 'learning': {
          const all = lessons.flatMap((l) => l.quiz.map((_, q) => ({ lessonId: l.id, q })))
          const fresh = all.filter((x) => !s.claimed[`learn:${x.lessonId}:${x.q}`])
          const x = pick(fresh.length ? fresh : all)
          s.pending = { kind: 'learning', ...x }
          break
        }
        case 'upgrade':
          s.upgradeDiscount = true
          log('upgradeToken')
          break
        case 'event': {
          const ev = pick(EVENTS)
          roll.eventId = ev.id
          const ef = ev.effect
          s.coins += ef.coins ?? 0
          s.xp += ef.xp ?? 0
          s.moves = Math.min(C.MAX_MOVES, s.moves + (ef.moves ?? 0))
          s.stabilityBase = Math.min(100, s.stabilityBase + (ef.stability ?? 0))
          log('event', { ref: ev.id, coins: ef.coins, xp: ef.xp })
          if (ev.challengeTopic) s.pending = { kind: 'challenge', challengeId: pickChallenge(ev.challengeTopic) }
          break
        }
        default:
          break
      }
      break
    }

    case 'skip':
      s.pending = null
      break

    case 'buy': {
      const plot = getPlot(action.plotId)
      if (!plot) throw new GameError('unknown_plot')
      if (s.plots[plot.id]) throw new GameError('already_owned')
      const offer = s.pending?.kind === 'land' && s.pending.plotId === plot.id ? s.pending.price : plot.price
      spend(offer)
      s.plots[plot.id] = {}
      if (s.pending?.kind === 'land') s.pending = null
      log('buy', { ref: plot.id, coins: -offer })
      break
    }

    case 'build': {
      const plot = getPlot(action.plotId)
      if (!plot) throw new GameError('unknown_plot')
      const owned = s.plots[plot.id]
      if (!owned) throw new GameError('not_owner')
      if (owned.b) throw new GameError('already_built')
      const def = getBuilding(action.building)
      if (!def) throw new GameError('unknown_building')
      if (!def.zones.includes(plot.zone)) throw new GameError('wrong_zone')
      const rs = reqStatus(s, def.req[0])
      if (!rs.ok) throw new GameError('locked', rs)
      spend(def.costs[0])
      owned.b = { type: def.type, level: 1 }
      log('build', { ref: `${def.type}:1`, coins: -def.costs[0] })
      break
    }

    case 'upgrade': {
      const plot = getPlot(action.plotId)
      if (!plot) throw new GameError('unknown_plot')
      const b = s.plots[plot.id]?.b
      if (!s.plots[plot.id]) throw new GameError('not_owner')
      if (!b) throw new GameError('no_building')
      if (b.level >= MAX_LEVEL) throw new GameError('max_level')
      const def = getBuilding(b.type)!
      const rs = reqStatus(s, def.req[b.level])
      if (!rs.ok) throw new GameError('locked', rs)
      const cost = upgradeCost(s, b.type, b.level)
      spend(cost)
      if (s.upgradeDiscount) s.upgradeDiscount = false
      b.level += 1
      log('upgrade', { ref: `${b.type}:${b.level}`, coins: -cost })
      break
    }

    case 'answerChallenge': {
      const c = getChallenge(action.challengeId)
      if (!c) throw new GameError('unknown_challenge')
      const opt = action.option
      if (!Number.isInteger(opt) || opt < 0 || opt >= c.options.length) throw new GameError('bad_option')
      const rec = s.ch[c.id] ?? { solved: false, attempts: 0, firstTry: false }
      const wasSolved = rec.solved
      rec.attempts += 1
      const correct = opt === c.correct
      let stabilityLost = 0
      let mission: string | undefined
      if (correct) {
        if (!wasSolved) {
          rec.solved = true
          rec.firstTry = rec.attempts === 1
        }
        grant(`challenge:${c.id}`, 'challenge', c.id)
        if (s.pending?.kind === 'challenge' && s.pending.challengeId === c.id) s.pending = null
      } else if (!wasSolved && rec.attempts === 1) {
        // Only the first wrong answer per challenge counts — no way to spiral down.
        const before = s.stabilityBase
        s.stabilityBase = Math.max(C.STABILITY_FLOOR, s.stabilityBase - C.STABILITY_WRONG)
        stabilityLost = before - s.stabilityBase
        if (!s.quiz[c.lessonId]?.passed && !s.missions.includes(c.lessonId)) s.missions = [...s.missions, c.lessonId].slice(-5)
        mission = c.lessonId
        log('wrong', { ref: c.id })
      }
      s.ch[c.id] = rec
      result.answer = {
        correct,
        option: opt,
        correctOption: correct ? c.correct : -1, // reveal only after a correct answer, so retrying stays meaningful
        feedback: c.options[opt].fb,
        principle: correct ? c.principle : undefined,
        firstSolve: correct && !wasSolved,
        stabilityLost,
        mission,
      }
      break
    }

    case 'answerLearning': {
      if (s.pending?.kind !== 'learning') throw new GameError('no_pending_learning')
      const { lessonId, q } = s.pending
      const qq = getLesson(lessonId)?.quiz[q]
      if (!qq) throw new GameError('unknown_question')
      const opt = action.option
      if (!Number.isInteger(opt) || opt < 0 || opt >= qq.options.length) throw new GameError('bad_option')
      const correct = opt === qq.correct
      if (correct) grant(`learn:${lessonId}:${q}`, 'learningCell', lessonId)
      s.pending = null
      result.answer = { correct, option: opt, correctOption: qq.correct, feedback: qq.explain, firstSolve: correct, stabilityLost: 0 }
      break
    }

    case 'quiz': {
      const l = getLesson(action.lessonId)
      if (!l) throw new GameError('unknown_lesson')
      const a = action.answers
      if (!Array.isArray(a) || a.length !== l.quiz.length || a.some((x, i) => !Number.isInteger(x) || x < 0 || x >= l.quiz[i].options.length)) {
        throw new GameError('bad_answers')
      }
      const score = a.filter((x, i) => x === l.quiz[i].correct).length
      const total = l.quiz.length
      const passed = score / total >= C.QUIZ_PASS_RATIO
      const prevQ = s.quiz[l.id]
      s.quiz[l.id] = { best: Math.max(prevQ?.best ?? 0, score), total, passed: (prevQ?.passed ?? false) || passed, at: iso }
      if (passed) {
        grant(`quiz:${l.id}`, 'quizPass', l.id)
        if (score === total) grant(`quizPerfect:${l.id}`, 'quizPerfect', l.id)
        s.missions = s.missions.filter((m) => m !== l.id)
      }
      result.quiz = { score, total, passed }
      break
    }

    case 'lectureOpen': {
      const l = getLesson(action.lessonId)
      if (!l) throw new GameError('unknown_lesson')
      if (!s.claimed[`lecture:${l.id}`] && !s.lectureOpen[l.id]) s.lectureOpen[l.id] = iso
      break
    }

    case 'lectureDone': {
      const l = getLesson(action.lessonId)
      if (!l) throw new GameError('unknown_lesson')
      if (s.claimed[`lecture:${l.id}`]) break
      const opened = s.lectureOpen[l.id]
      if (!opened) throw new GameError('lecture_not_opened')
      const elapsed = (now.getTime() - Date.parse(opened)) / 1000
      if (elapsed < C.LECTURE_MIN_SECONDS) {
        result.lecture = { secondsLeft: Math.ceil(C.LECTURE_MIN_SECONDS - elapsed) }
        break
      }
      grant(`lecture:${l.id}`, 'lecture', l.id)
      delete s.lectureOpen[l.id]
      break
    }

    case 'focusStart': {
      const m = action.minutes
      if (!Number.isInteger(m) || m < 1 || m > 180) throw new GameError('bad_minutes')
      s.focus = { startedAt: iso, minutes: m }
      break
    }

    case 'focusDone': {
      const f = s.focus
      if (!f) throw new GameError('no_focus_session')
      s.focus = null
      const elapsed = (now.getTime() - Date.parse(f.startedAt)) / 1000
      if (f.minutes < C.FOCUS_MIN_MINUTES) {
        result.focus = { rewarded: false, reason: 'short' }
        break
      }
      if (elapsed < f.minutes * 60 - 10) {
        result.focus = { rewarded: false, reason: 'too_fast' }
        break
      }
      const used = Object.keys(s.claimed).filter((k) => k.startsWith(`focus:${today}:`)).length
      if (used >= C.FOCUS_DAILY_LIMIT) {
        result.focus = { rewarded: false, reason: 'daily_limit' }
        break
      }
      grant(`focus:${today}:${used + 1}`, 'focus')
      result.focus = { rewarded: true }
      break
    }

    default:
      throw new GameError('unknown_action')
  }

  s.updatedAt = iso
  return { state: s, result }
}

/** Used to validate free-form JSON from the network before it reaches `apply`. */
export function parseAction(x: unknown): Action {
  if (!x || typeof x !== 'object') throw new GameError('bad_action')
  const a = x as Record<string, unknown>
  const str = (k: string) => (typeof a[k] === 'string' ? (a[k] as string).slice(0, 64) : '')
  const num = (k: string) => (typeof a[k] === 'number' ? (a[k] as number) : NaN)
  switch (a.type) {
    case 'get': case 'roll': case 'skip': case 'focusDone':
      return { type: a.type }
    case 'rename':
      return { type: 'rename', cityName: typeof a.cityName === 'string' ? a.cityName.slice(0, 200) : '', mayor: typeof a.mayor === 'string' ? a.mayor.slice(0, 200) : '' }
    case 'buy': case 'upgrade':
      return { type: a.type, plotId: str('plotId') }
    case 'build':
      return { type: 'build', plotId: str('plotId'), building: str('building') }
    case 'answerChallenge':
      return { type: 'answerChallenge', challengeId: str('challengeId'), option: num('option') }
    case 'answerLearning':
      return { type: 'answerLearning', option: num('option') }
    case 'quiz':
      return { type: 'quiz', lessonId: str('lessonId'), answers: Array.isArray(a.answers) ? (a.answers as unknown[]).slice(0, 50).map((v) => (typeof v === 'number' ? v : NaN)) : [] }
    case 'lectureOpen': case 'lectureDone':
      return { type: a.type, lessonId: str('lessonId') }
    case 'focusStart':
      return { type: 'focusStart', minutes: num('minutes') }
    default:
      throw new GameError('unknown_action')
  }
}

export { PLOTS, BUILDINGS }
