/**
 * My City tests — engine rules + API security. Run: npm run test:city
 * Uses Vite's SSR loader so the TypeScript sources run as-is (no extra test dependencies).
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const dataDir = mkdtempSync(join(tmpdir(), 'city-test-'))
process.env.CITY_DATA_FILE = join(dataDir, 'db.json')
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.KV_REST_API_URL

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const E = await vite.ssrLoadModule('/src/game/engine.ts')
const { BOARD } = await vite.ssrLoadModule('/src/game/board.ts')
const { CHALLENGES, resolveLaw } = await vite.ssrLoadModule('/src/game/challenges.ts')
const { lessons } = await vite.ssrLoadModule('/src/data/lessons.ts')
const C = await vite.ssrLoadModule('/src/game/config.ts')
const api = await vite.ssrLoadModule('/api/city.ts')

let passed = 0
const tests = []
const test = (name, fn) => tests.push([name, fn])

const T0 = new Date('2026-12-07T08:00:00Z')
const ctx = (now = T0, seq = [0.5]) => {
  let i = 0
  return { now, rng: () => seq[i++ % seq.length] }
}
const at = (sec) => new Date(T0.getTime() + sec * 1000)
const fresh = () => E.newCity('player123', T0)
const run = (s, a, c = ctx()) => E.apply(s, a, c)
const throwsCode = (fn, code) => assert.throws(fn, (e) => e.code === code, `expected ${code}`)
const correctAnswers = (l) => l.quiz.map((q) => q.correct)

// ───────── content integrity ─────────
test('every challenge has a valid lesson, verified law and exactly one correct option', () => {
  const ids = new Set()
  for (const c of CHALLENGES) {
    assert.ok(!ids.has(c.id), `dup ${c.id}`)
    ids.add(c.id)
    assert.ok(lessons.find((l) => l.id === c.lessonId), c.id)
    assert.ok(c.correct >= 0 && c.correct < c.options.length, c.id)
    const law = resolveLaw(c)
    assert.equal(law.length, c.law.length, `${c.id}: every referenced law entry must exist and be verified`)
  }
  assert.ok(new Set(CHALLENGES.map((c) => c.topic)).size >= 7)
})

test('board is a closed loop of 20 cells with all cell types', () => {
  assert.equal(BOARD.length, 20)
  for (const t of ['start', 'land', 'bonus', 'challenge', 'learning', 'upgrade', 'event']) assert.ok(BOARD.some((c) => c.type === t), t)
})

// ───────── quiz rewards ─────────
test('quiz pass grants coins once; retake does not duplicate', () => {
  const l = lessons[0]
  let s = fresh()
  const r1 = run(s, { type: 'quiz', lessonId: l.id, answers: correctAnswers(l) })
  s = r1.state
  const gained = s.coins - C.START_COINS
  assert.ok(gained >= C.REWARDS.quizPass.coins + C.REWARDS.quizPerfect.coins)
  assert.ok(s.quiz[l.id].passed)
  const r2 = run(s, { type: 'quiz', lessonId: l.id, answers: correctAnswers(l) })
  assert.equal(r2.state.coins, s.coins)
  assert.equal(r2.result.granted.length, 0)
})

test('failing quiz (<70%) gives nothing; later perfect retake gives pass + perfect once', () => {
  const l = lessons[1]
  let s = fresh()
  const wrong = l.quiz.map((q) => (q.correct + 1) % q.options.length)
  s = run(s, { type: 'quiz', lessonId: l.id, answers: wrong }).state
  assert.equal(s.coins, C.START_COINS)
  assert.equal(s.quiz[l.id].passed, false)
  const r = run(s, { type: 'quiz', lessonId: l.id, answers: correctAnswers(l) })
  assert.deepEqual(r.result.granted.map((g) => g.k).sort(), ['quizPass', 'quizPerfect'])
})

test('quiz answers are validated', () => {
  const l = lessons[0]
  throwsCode(() => run(fresh(), { type: 'quiz', lessonId: l.id, answers: [0] }), 'bad_answers')
  throwsCode(() => run(fresh(), { type: 'quiz', lessonId: l.id, answers: l.quiz.map(() => 99) }), 'bad_answers')
  throwsCode(() => run(fresh(), { type: 'quiz', lessonId: 'nope', answers: [] }), 'unknown_lesson')
})

// ───────── lecture & focus ─────────
test('lecture reward needs time on page and is granted once', () => {
  const l = lessons[0]
  let s = run(fresh(), { type: 'lectureOpen', lessonId: l.id }).state
  const early = run(s, { type: 'lectureDone', lessonId: l.id }, ctx(at(10)))
  assert.ok(early.result.lecture.secondsLeft > 0)
  assert.equal(early.state.coins, C.START_COINS)
  s = run(s, { type: 'lectureDone', lessonId: l.id }, ctx(at(C.LECTURE_MIN_SECONDS + 1))).state
  assert.equal(s.coins, C.START_COINS + C.REWARDS.lecture.coins)
  const again = run(s, { type: 'lectureDone', lessonId: l.id }, ctx(at(500)))
  assert.equal(again.state.coins, s.coins)
})

test('focus session: must actually last; daily limit', () => {
  let s = run(fresh(), { type: 'focusStart', minutes: 25 }).state
  const tooFast = run(s, { type: 'focusDone' }, ctx(at(60)))
  assert.equal(tooFast.result.focus.rewarded, false)
  let t = 0
  for (let i = 0; i < C.FOCUS_DAILY_LIMIT + 1; i++) {
    s = run(s, { type: 'focusStart', minutes: 25 }, ctx(at(t))).state
    t += 25 * 60
    const r = run(s, { type: 'focusDone' }, ctx(at(t)))
    s = r.state
    assert.equal(r.result.focus.rewarded, i < C.FOCUS_DAILY_LIMIT)
  }
})

// ───────── board ─────────
test('roll consumes a move, moves the token by dice sum and blocks while an action is pending', () => {
  // rng 0.0 → dice 1+1 = 2 → cell 2 (challenge)
  const r = run(fresh(), { type: 'roll' }, ctx(T0, [0]))
  assert.deepEqual(r.result.roll.dice, [1, 1])
  assert.equal(r.state.pos, 2)
  assert.equal(r.state.moves, C.START_MOVES - 1)
  assert.equal(r.state.pending.kind, 'challenge')
  throwsCode(() => run(r.state, { type: 'roll' }), 'pending_action')
  const skipped = run(r.state, { type: 'skip' }).state
  assert.equal(skipped.pending, null)
})

test('no moves → cannot roll; a new day refills free moves', () => {
  let s = fresh()
  s.moves = 0
  throwsCode(() => run(s, { type: 'roll' }), 'no_moves')
  const tomorrow = new Date(T0.getTime() + 86400_000)
  const r = run(s, { type: 'get' }, ctx(tomorrow))
  assert.equal(r.state.moves, C.DAILY_FREE_MOVES)
})

test('passing Start wraps position and pays passStart', () => {
  const s = fresh()
  s.pos = 18
  const r = run(s, { type: 'roll' }, ctx(T0, [0.99, 0.99])) // 6+6
  assert.equal(r.state.pos, (18 + 12) % 20)
  assert.equal(r.result.roll.passedStart, true)
  assert.equal(r.state.laps, 1)
})

test('land cell offers a discount that buy honours', () => {
  const s = fresh()
  // pos 0 + 1+0? dice min is 2 → put token so that 2 steps land on cell 3 (p2)
  s.pos = 1
  const r = run(s, { type: 'roll' }, ctx(T0, [0]))
  assert.equal(r.state.pending.kind, 'land')
  const price = r.state.pending.price
  const b = run(r.state, { type: 'buy', plotId: r.state.pending.plotId })
  assert.equal(b.state.coins, r.state.coins - price)
  assert.ok(b.state.plots.p2)
  assert.equal(b.state.pending, null)
})

// ───────── property / buildings ─────────
test('buy validations: unknown, already owned, not enough coins', () => {
  let s = fresh()
  throwsCode(() => run(s, { type: 'buy', plotId: 'zzz' }), 'unknown_plot')
  s = run(s, { type: 'buy', plotId: 'p1' }).state
  throwsCode(() => run(s, { type: 'buy', plotId: 'p1' }), 'already_owned')
  s.coins = 5
  throwsCode(() => run(s, { type: 'buy', plotId: 'p3' }), 'not_enough_coins')
})

test('build requires ownership, right zone and unlocked requirement', () => {
  let s = fresh()
  s.coins = 5000
  throwsCode(() => run(s, { type: 'build', plotId: 'p4', building: 'legal' }), 'not_owner')
  s = run(s, { type: 'buy', plotId: 'p4' }).state // civic
  throwsCode(() => run(s, { type: 'build', plotId: 'p4', building: 'school' }), 'wrong_zone')
  throwsCode(() => run(s, { type: 'build', plotId: 'p4', building: 'legal' }), 'locked')
  const l = lessons.find((x) => x.id === 'legal-help')
  s = run(s, { type: 'quiz', lessonId: l.id, answers: correctAnswers(l) }).state
  s = run(s, { type: 'build', plotId: 'p4', building: 'legal' }).state
  assert.deepEqual(s.plots.p4.b, { type: 'legal', level: 1 })
  throwsCode(() => run(s, { type: 'build', plotId: 'p4', building: 'legal' }), 'already_built')
})

test('upgrade: costs coins, respects requirements, uses upgrade-cell discount once, stops at max level', () => {
  let s = fresh()
  s.coins = 100000
  s = run(s, { type: 'buy', plotId: 'p3' }).state
  s = run(s, { type: 'build', plotId: 'p3', building: 'park' }).state
  s.upgradeDiscount = true
  const before = s.coins
  s = run(s, { type: 'upgrade', plotId: 'p3' }).state
  assert.equal(before - s.coins, Math.round(180 * 0.5))
  assert.equal(s.upgradeDiscount, false)
  assert.equal(s.plots.p3.b.level, 2)
  throwsCode(() => run(s, { type: 'upgrade', plotId: 'p3' }), 'locked') // L3 needs 2 challenges
  for (const c of CHALLENGES.slice(0, 5)) s = run(s, { type: 'answerChallenge', challengeId: c.id, option: c.correct }).state
  s = run(s, { type: 'upgrade', plotId: 'p3' }).state
  s = run(s, { type: 'upgrade', plotId: 'p3' }).state
  assert.equal(s.plots.p3.b.level, 4)
  throwsCode(() => run(s, { type: 'upgrade', plotId: 'p3' }), 'max_level')
})

// ───────── legal challenges ─────────
test('wrong answer: feedback, small stability drop once, mission, retry allowed; correct answer rewards once', () => {
  const c = CHALLENGES[0]
  const wrong = (c.correct + 1) % c.options.length
  let s = fresh()
  let r = run(s, { type: 'answerChallenge', challengeId: c.id, option: wrong })
  assert.equal(r.result.answer.correct, false)
  assert.equal(r.result.answer.correctOption, -1, 'correct option not revealed on wrong answer')
  assert.equal(r.result.answer.stabilityLost, C.STABILITY_WRONG)
  assert.ok(r.state.missions.includes(c.lessonId))
  s = r.state
  r = run(s, { type: 'answerChallenge', challengeId: c.id, option: wrong })
  assert.equal(r.result.answer.stabilityLost, 0, 'repeated wrong answers do not keep draining')
  s = r.state
  r = run(s, { type: 'answerChallenge', challengeId: c.id, option: c.correct })
  assert.equal(r.result.answer.correct, true)
  assert.ok(r.result.answer.principle)
  assert.equal(r.state.coins, s.coins + C.REWARDS.challenge.coins)
  s = r.state
  r = run(s, { type: 'answerChallenge', challengeId: c.id, option: c.correct })
  assert.equal(r.state.coins, s.coins, 'no duplicate challenge reward')
})

test('stability never drops below the floor and buildings are never removed', () => {
  let s = fresh()
  s.coins = 1000
  s = run(s, { type: 'buy', plotId: 'p3' }).state
  s = run(s, { type: 'build', plotId: 'p3', building: 'park' }).state
  for (const c of CHALLENGES) s = run(s, { type: 'answerChallenge', challengeId: c.id, option: (c.correct + 1) % c.options.length }).state
  assert.ok(s.stabilityBase >= C.STABILITY_FLOOR)
  assert.deepEqual(s.plots.p3.b, { type: 'park', level: 1 })
})

test('weekly goal reward after N learning activities, once per week', () => {
  let s = fresh()
  for (const c of CHALLENGES.slice(0, C.WEEKLY_GOAL_ACTIVITIES + 2)) s = run(s, { type: 'answerChallenge', challengeId: c.id, option: c.correct }).state
  const weekly = Object.keys(s.claimed).filter((k) => k.startsWith('week:'))
  assert.equal(weekly.length, 1)
})

test('streak bonus on the 3rd consecutive day', () => {
  let s = fresh()
  for (let d = 0; d < 3; d++) {
    const c = CHALLENGES[d]
    s = run(s, { type: 'answerChallenge', challengeId: c.id, option: c.correct }, ctx(new Date(T0.getTime() + d * 86400_000))).state
  }
  assert.equal(Object.keys(s.claimed).filter((k) => k.startsWith('streak:')).length, 1)
  assert.equal(E.derive(s, new Date(T0.getTime() + 2 * 86400_000)).streak, 3)
})

test('literacy and score do not depend on coins', () => {
  const a = fresh()
  const b = fresh()
  b.coins = 999999
  assert.equal(E.derive(a).score, E.derive(b).score)
  const l = lessons[0]
  const c = run(a, { type: 'quiz', lessonId: l.id, answers: correctAnswers(l) }).state
  assert.ok(E.derive(c).literacy > E.derive(a).literacy)
})

test('parseAction rejects junk and does not pass through extra fields', () => {
  throwsCode(() => E.parseAction(null), 'bad_action')
  throwsCode(() => E.parseAction({ type: 'setCoins', coins: 1e9 }), 'unknown_action')
  assert.deepEqual(E.parseAction({ type: 'roll', coins: 1e9 }), { type: 'roll' })
})

// ───────── API (server) ─────────
const post = async (action, token) => {
  const res = await api.POST(new Request('http://x/api/city', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ action }),
  }))
  return { status: res.status, body: await res.json() }
}

test('API: new guest gets a signed token and a persisted city', async () => {
  const r = await post({ type: 'get' })
  assert.equal(r.status, 200)
  assert.ok(r.body.token)
  assert.equal(r.body.state.coins, C.START_COINS)
  const again = await post({ type: 'get' }, r.body.token)
  assert.equal(again.body.state.id, r.body.state.id)
  assert.equal(again.body.token, undefined)
})

test('API: forged / tampered token is not accepted as another player', async () => {
  const a = await post({ type: 'get' })
  const [id] = a.body.token.split('.')
  const forged = await post({ type: 'get' }, `${id}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`)
  assert.notEqual(forged.body.state.id, id)
  assert.ok(forged.body.token, 'a new guest is issued instead')
})

test('API: client cannot set its own balance; invalid purchase rejected with 400', async () => {
  const a = await post({ type: 'get' })
  const t = a.body.token
  const hack = await post({ type: 'get', coins: 1e9, state: { coins: 1e9 } }, t)
  assert.equal(hack.body.state.coins, C.START_COINS)
  const tooExpensive = await post({ type: 'buy', plotId: 'p11' }, t) // 220 > 150
  assert.equal(tooExpensive.status, 400)
  assert.equal(tooExpensive.body.error, 'not_enough_coins')
})

test('API: parallel duplicate quiz submissions grant the reward once', async () => {
  const a = await post({ type: 'get' })
  const t = a.body.token
  const l = lessons[2]
  await Promise.all(Array.from({ length: 6 }, () => post({ type: 'quiz', lessonId: l.id, answers: correctAnswers(l) }, t)))
  const s = (await post({ type: 'get' }, t)).body.state
  const expected = C.START_COINS + C.REWARDS.quizPass.coins + C.REWARDS.quizPerfect.coins
  assert.equal(s.coins, expected)
})

test('API: state survives a module reload (persistence on disk)', async () => {
  const a = await post({ type: 'buy', plotId: 'p3' })
  const t = a.body.token
  const store = await vite.ssrLoadModule('/api/_lib/store.ts')
  store.setStore(null) // drop in-memory cache → forces re-read from file
  const s = (await post({ type: 'get' }, t)).body.state
  assert.ok(s.plots.p3)
})

test('API: leaderboard lists players sorted by score, without coins', async () => {
  const res = await api.GET(new Request('http://x/api/city?view=leaderboard'))
  const body = await res.json()
  assert.ok(body.players.length > 0)
  assert.ok(!('coins' in body.players[0]))
  for (let i = 1; i < body.players.length; i++) assert.ok(body.players[i - 1].score >= body.players[i].score)
})

for (const [name, fn] of tests) {
  try {
    await fn()
    passed++
    console.log(`  ✓ ${name}`)
  } catch (e) {
    console.error(`  ✗ ${name}\n    ${e.stack?.split('\n').slice(0, 3).join('\n    ')}`)
    process.exitCode = 1
  }
}
console.log(`\n${passed}/${tests.length} passed`)
await vite.close()
rmSync(dataDir, { recursive: true, force: true })
