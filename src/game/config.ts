/**
 * My City — all economy numbers in one place.
 * Change values here; both the server (api/city.ts) and the UI read them.
 */

export type Reward = { coins: number; xp: number; moves?: number; stability?: number }

export const REWARDS = {
  /** Lecture read (lesson open for at least LECTURE_MIN_SECONDS). Once per lesson. */
  lecture: { coins: 20, xp: 10, moves: 1 },
  /** Quiz passed with ≥ QUIZ_PASS_RATIO. Once per lesson. */
  quizPass: { coins: 50, xp: 40, moves: 3, stability: 2 },
  /** Extra for a perfect quiz score. Once per lesson. */
  quizPerfect: { coins: 20, xp: 15 },
  /** Legal Challenge solved (first time it is solved). */
  challenge: { coins: 40, xp: 30, moves: 1, stability: 3 },
  /** Learning Center cell question answered correctly. Once per question. */
  learningCell: { coins: 15, xp: 10 },
  /** Weekly learning goal reached. Once per ISO week. */
  weeklyGoal: { coins: 100, xp: 50, moves: 3 },
  /** Finished Focus Room session (≥ FOCUS_MIN_MINUTES). At most FOCUS_DAILY_LIMIT per day. */
  focus: { coins: 10, xp: 5, moves: 1 },
  /** Learning streak: first learning activity of a day when the streak is ≥ STREAK_MIN_DAYS. */
  streak: { coins: 15, xp: 5 },
  /** Passing the Start cell on the board. */
  passStart: { coins: 15, xp: 0 },
} satisfies Record<string, Reward>

export const QUIZ_PASS_RATIO = 0.7
export const LECTURE_MIN_SECONDS = 60
export const FOCUS_MIN_MINUTES = 15
export const FOCUS_DAILY_LIMIT = 3
export const WEEKLY_GOAL_ACTIVITIES = 5
export const STREAK_MIN_DAYS = 3

export const START_COINS = 150
export const START_MOVES = 5
/** Each new day the player has at least this many dice rolls. */
export const DAILY_FREE_MOVES = 3
export const MAX_MOVES = 30

export const STABILITY_START = 65
/** Wrong Legal Challenge answer lowers stability by this — never below STABILITY_FLOOR. */
export const STABILITY_WRONG = 4
export const STABILITY_FLOOR = 25

/** Discount when buying land you landed on with the dice. */
export const LAND_CELL_DISCOUNT = 0.3
/** Discount for one upgrade after landing on an Upgrade cell. */
export const UPGRADE_CELL_DISCOUNT = 0.5

export const BONUS_RANGE: [number, number] = [10, 25]

export const NAME_MAX = 24
