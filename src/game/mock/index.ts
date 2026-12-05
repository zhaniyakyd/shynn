/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  MOCK DATA: DEMO MODE ONLY
 * ─────────────────────────────────────────────────────────────────────────────
 * Used only when the My City backend (/api/city) is unreachable, e.g. a deploy
 * without the API or without a database. In that case the UI shows a "Demo"
 * badge and runs on this data in memory: nothing is saved, nothing is sent.
 *
 * Production logic never imports this file directly; src/lib/city.tsx loads it
 * with a dynamic import() only after the API has failed.
 * Delete this folder once the backend is always available.
 */
import { apply, newCity, summary, weekKey, type Action, type CityState, type Summary } from '../engine'

const DAY = 86400_000

/** A mid-game city, so every screen has something realistic to show. */
export function mockCity(now = new Date()): CityState {
  const c = newCity('demo-city', now)
  const iso = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY).toISOString()
  const day = (daysAgo: number) => new Date(now.getTime() + 5 * 3600_000 - daysAgo * DAY).toISOString().slice(0, 10)
  return {
    ...c,
    cityName: 'Жаңа Шың',
    mayor: 'Демо әкім',
    coins: 640,
    xp: 520,
    moves: 6,
    stabilityBase: 71,
    pos: 7,
    laps: 3,
    plots: {
      p1: { b: { type: 'residential', level: 2 } },
      p2: { b: { type: 'school', level: 3 } },
      p3: { b: { type: 'park', level: 2 } },
      p4: { b: { type: 'legal', level: 1 } },
      p5: {},
      p6: { b: { type: 'government', level: 1 } },
      p7: { b: { type: 'hospital', level: 2 } },
      p10: { b: { type: 'university', level: 1 } },
    },
    quiz: Object.fromEntries(
      ['equality-court', 'right-to-education', 'legal-help', 'appeal-state-bodies', 'bullying', 'return-14-days'].map((id, i) => [
        id,
        { best: i % 3 === 2 ? 2 : 3, total: 3, passed: true, at: iso(i + 1) },
      ]),
    ),
    ch: Object.fromEntries(
      ['ch-return-size', 'ch-lost-receipt', 'ch-photo-posted', 'ch-free-gift', 'ch-summer-job'].map((id, i) => [id, { solved: true, attempts: 1 + (i % 2), firstTry: i % 2 === 0 }]),
    ),
    claimed: { 'lecture:equality-court': iso(5), 'quiz:equality-court': iso(5) },
    days: [day(3), day(2), day(1)],
    week: { [weekKey(now)]: 3 },
    missions: ['personal-data'],
    upgradeDiscount: true,
    lastRoll: [3, 4],
    log: [
      { at: iso(0.1), k: 'challenge', coins: 40, xp: 30 },
      { at: iso(0.2), k: 'upgrade', coins: -800, ref: 'school:3' },
      { at: iso(0.5), k: 'quizPass', coins: 50, xp: 40 },
      { at: iso(1), k: 'build', coins: -250, ref: 'government:1' },
      { at: iso(1.2), k: 'weeklyGoal', coins: 100, xp: 50 },
      { at: iso(2), k: 'buy', coins: -110, ref: 'p5' },
      { at: iso(2.5), k: 'lecture', coins: 20, xp: 10 },
    ],
  }
}

/** Fictional rival cities for the demo leaderboard. */
const RIVALS: [string, string, number, number, number, number, number, number][] = [
  // cityName, mayor, level, devLevel, literacy, lessons, challenges, buildings
  ['Алтын Дала', 'Айгерім', 6, 4, 78, 12, 14, 10],
  ['Көкжиек', 'Нұрислам', 5, 4, 71, 11, 11, 9],
  ['Жастар қаласы', 'Мадина', 4, 3, 64, 9, 9, 7],
  ['Самғау', 'Ерасыл', 4, 3, 52, 8, 6, 6],
  ['Әділет', 'Аружан', 3, 2, 47, 6, 7, 4],
  ['Тұран', 'Бекзат', 3, 2, 39, 5, 4, 4],
  ['Нұрлы жол', 'Дана', 2, 2, 31, 4, 3, 3],
  ['Шұғыла', 'Алихан', 2, 1, 22, 3, 2, 2],
]

export function mockLeaderboard(me: CityState): Summary[] {
  const rivals: Summary[] = RIVALS.map(([cityName, mayor, level, devLevel, literacy, lessons, challenges, buildings], i) => {
    const development = buildings * 22 + 30
    const achievements = Math.min(12, Math.round(challenges / 2) + 2)
    return {
      id: `rival-${i}`,
      cityName,
      mayor,
      level,
      devLevel,
      development,
      literacy,
      lessons,
      challenges,
      achievements,
      buildings,
      score: development * 2 + literacy * 5 + challenges * 15 + level * 10 + achievements * 25,
      updatedAt: me.updatedAt,
    }
  })
  return [...rivals, summary(me)].sort((a, b) => b.score - a.score)
}

/** Demo actions run in the browser only, in memory. Not persisted, not trusted. */
export function mockApply(state: CityState, action: Action) {
  return apply(state, action, { now: new Date(), rng: Math.random })
}
