import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpCircle, CheckCircle2, Coins, Flag, Gavel, Gift, GraduationCap, MapPin, Sparkles, XCircle, Zap } from 'lucide-react'
import { BOARD, CELL_STYLE, cellGridPos, getEvent, type CellType } from '../../game/board'
import { getPlot, ZONE_COLOR, ZONE_LABEL } from '../../game/buildings'
import { LAND_CELL_DISCOUNT } from '../../game/config'
import type { Pending, Result } from '../../game/engine'
import { getLesson } from '../../data/lessons'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'
import { ChallengeCard, Die } from './parts'

const ICON: Record<CellType, typeof Flag> = {
  start: Flag, land: MapPin, bonus: Gift, challenge: Gavel, learning: GraduationCap, upgrade: ArrowUpCircle, event: Sparkles,
}

const STEP_MS = 190

export default function Board() {
  const { state, call, tr, errText } = useCity(false)
  const { lang } = useI18n()
  const [shownPos, setShownPos] = useState(state?.pos ?? 0)
  const [rolling, setRolling] = useState(false)
  const [walking, setWalking] = useState(false)
  const [dice, setDice] = useState<[number, number]>(state?.lastRoll ?? [3, 4])
  const [last, setLast] = useState<NonNullable<Result['roll']> | null>(null)
  const [err, setErr] = useState<string | null>(null)
  // keeps an answered challenge/question on screen after the server clears `pending`
  const [held, setHeld] = useState<Pending | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current)
  }, [])

  if (!state) return null
  const busy = rolling || walking

  const roll = async () => {
    setErr(null)
    setLast(null)
    setHeld(null)
    setShownPos(state.pos)
    setRolling(true)
    const started = Date.now()
    const r = await call({ type: 'roll' })
    await new Promise((res) => setTimeout(res, Math.max(0, 650 - (Date.now() - started))))
    setRolling(false)
    if (!r.ok || !r.result.roll) {
      if (!r.ok) setErr(errText(r.error))
      return
    }
    const rr = r.result.roll
    setDice(rr.dice)
    // walk the token one cell at a time
    setWalking(true)
    let p = rr.from
    const steps = rr.dice[0] + rr.dice[1]
    let n = 0
    timer.current = setInterval(() => {
      p = (p + 1) % BOARD.length
      n++
      setShownPos(p)
      if (n >= steps) {
        if (timer.current) clearInterval(timer.current)
        setWalking(false)
        setLast(rr)
      }
    }, STEP_MS)
  }

  const skip = () => call({ type: 'skip' })
  const pending = busy ? null : state.pending
  const card = held ?? (pending && pending.kind !== 'land' ? pending : null)
  const closeCard = () => {
    setHeld(null)
    if (state.pending && state.pending.kind !== 'land') void skip()
  }
  const tokenPos = walking || rolling ? shownPos : state.pos
  const tp = cellGridPos(tokenPos)

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* board */}
      <section className="rounded-3xl bg-white p-2 ring-1 ring-navy-900/5 sm:p-4">
        <div className="relative mx-auto aspect-square w-full max-w-[640px]" data-testid="board">
          <div className="grid h-full w-full grid-cols-6 grid-rows-6 gap-1 sm:gap-1.5">
            {BOARD.map((cell, i) => {
              const { row, col } = cellGridPos(i)
              const st = CELL_STYLE[cell.type]
              const Icon = ICON[cell.type]
              const plot = cell.plotId ? getPlot(cell.plotId) : null
              const owned = plot && state.plots[plot.id]
              return (
                <div
                  key={i}
                  data-cell={i}
                  className={`relative flex flex-col items-center justify-center overflow-hidden rounded-lg p-0.5 text-center sm:rounded-xl sm:p-1 ${last && !walking && i === last.to ? 'land-pulse' : ''} ${cell.type === 'start' ? 'ring-2 ring-navy-900/80' : ''}`}
                  style={{ gridRow: row + 1, gridColumn: col + 1, background: st.soft, boxShadow: `inset 0 -3px 0 ${st.color}33` }}
                  title={plot ? plot.name[lang] : st.label[lang]}
                >
                  {plot && <span className="absolute inset-x-0 top-0 h-1.5 sm:h-2" style={{ background: owned ? ZONE_COLOR[plot.zone] : 'transparent', borderBottom: owned ? '1px solid #ffffffaa' : undefined }} />}
                  {plot && owned && <span className="absolute right-0.5 top-1.5 h-2 w-2 rounded-full bg-lime-dark ring-2 ring-white sm:right-1 sm:top-2.5" aria-hidden="true" />}
                  <Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" style={{ color: st.color }} />
                  <span className="mt-0.5 line-clamp-2 text-[8px] font-bold leading-tight sm:text-[10px] md:text-[11px]" style={{ color: st.color }}>
                    {plot ? plot.name[lang] : st.label[lang]}
                  </span>
                  {plot && (
                    <span className="hidden text-[9px] font-semibold text-navy-900/50 sm:block">
                      {owned ? <CheckCircle2 size={11} className="inline text-lime-dark" /> : `${plot.price}`}
                    </span>
                  )}
                </div>
              )
            })}
            {/* center */}
            <div className="relative col-start-2 col-end-6 row-start-2 row-end-6 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-navy-950 p-2 text-white sm:gap-4 sm:p-4">
              <div className="grid-bg absolute inset-0 opacity-60" />
              <p className="font-display relative text-center text-[11px] font-bold uppercase tracking-[0.2em] text-lime sm:text-xs">{state.cityName}</p>
              <div className="relative flex gap-2 sm:gap-4">
                <Die value={dice[0]} rolling={rolling} />
                <Die value={dice[1]} rolling={rolling} />
              </div>
              <button
                onClick={roll}
                disabled={busy || !!state.pending || state.moves < 1}
                className="relative rounded-xl bg-lime px-3 py-2 text-xs font-bold text-navy-950 shadow-[0_10px_30px_-10px_rgba(198,244,50,.8)] transition hover:-translate-y-0.5 hover:bg-[#d4ff4a] disabled:translate-y-0 disabled:opacity-40 sm:rounded-2xl sm:px-6 sm:py-3 sm:text-base"
                data-testid="roll"
              >
                {rolling ? tr('rolling') : tr('roll')}
              </button>
              <p className="relative flex items-center gap-1 text-[11px] text-white/70 sm:text-sm"><Zap size={14} className="text-sky" /> <b className="text-white">{state.moves}</b> {tr('moves_left')}</p>
            </div>
          </div>
          {/* token */}
          <div
            className="pointer-events-none absolute flex items-start justify-end p-[2%] transition-[left,top] duration-150 ease-out"
            style={{ left: `${(tp.col / 6) * 100}%`, top: `${(tp.row / 6) * 100}%`, width: `${100 / 6}%`, height: `${100 / 6}%` }}
            data-testid="token"
            data-pos={tokenPos}
          >
            <span className={`token-bob flex h-[38%] w-[38%] items-center justify-center rounded-full border-[3px] border-white bg-royal text-[10px] font-black text-lime shadow-[0_6px_16px_rgba(13,18,51,.45)] sm:text-sm`}>
              ★
            </span>
          </div>
        </div>
        {/* legend */}
        <ul className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 px-2 text-[11px] font-semibold text-navy-900/60">
          {(Object.keys(CELL_STYLE) as CellType[]).map((k) => (
            <li key={k} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CELL_STYLE[k].color }} /> {CELL_STYLE[k].label[lang]}</li>
          ))}
        </ul>
      </section>

      {/* action panel */}
      <section className="min-w-0 space-y-4" aria-live="polite">
        {err && <p className="rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-800">{err}</p>}

        {state.moves < 1 && !state.pending && !busy && (
          <div className="rounded-3xl bg-amber-50 p-5 text-sm text-amber-900 ring-1 ring-amber-200">
            <p>{tr('no_moves')}</p>
            <Link to="/theory" className="mt-3 inline-block rounded-xl bg-navy-900 px-4 py-2 font-semibold text-white hover:bg-royal">{tr('go_learn')}</Link>
          </div>
        )}

        {last && !walking && (
          <div className="fade-up rounded-3xl bg-white p-5 ring-1 ring-navy-900/5" data-testid="roll-result">
            <p className="text-sm text-navy-900/60">{tr('you_landed')}</p>
            <p className="font-display mt-1 flex items-center gap-2 text-xl font-bold" style={{ color: CELL_STYLE[BOARD[last.to].type].color }}>
              {(() => { const I = ICON[BOARD[last.to].type]; return <I size={22} /> })()}
              {CELL_STYLE[BOARD[last.to].type].label[lang]} <span className="text-sm text-navy-900/40">({last.dice[0]} + {last.dice[1]})</span>
            </p>
            {last.passedStart && <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-lime-dark"><Flag size={15} /> {tr('passed_start')}</p>}
            {last.bonus && <p className="mt-2 flex items-center gap-2 font-semibold text-amber-600"><Coins size={16} /> {tr('bonus_got')}: +{last.bonus}</p>}
            {BOARD[last.to].type === 'upgrade' && (
              <p className="mt-2 text-sm font-semibold text-royal">{tr('upgrade_token')} <Link to="/city/build" className="underline">{tr('tab_build')} →</Link></p>
            )}
            {last.eventId && (() => {
              const ev = getEvent(last.eventId)
              if (!ev) return null
              return (
                <div className="mt-3 rounded-2xl bg-sky/10 p-4">
                  <p className="font-semibold">{ev.title[lang]}</p>
                  <p className="text-sm text-navy-900/70">{ev.text[lang]}</p>
                  <p className="mt-1 flex flex-wrap gap-3 text-sm font-semibold">
                    {ev.effect.coins && <span className="text-amber-600">+{ev.effect.coins} {tr('coins').toLowerCase()}</span>}
                    {ev.effect.xp && <span className="text-royal">+{ev.effect.xp} XP</span>}
                    {ev.effect.stability && <span className="text-lime-dark">+{ev.effect.stability}% {tr('stability').toLowerCase()}</span>}
                    {ev.effect.moves && <span className="text-sky">+{ev.effect.moves} {tr('moves').toLowerCase()}</span>}
                  </p>
                </div>
              )
            })()}
          </div>
        )}

        {pending?.kind === 'land' && (() => {
          const plot = getPlot(pending.plotId)!
          return (
            <div className="fade-up rounded-3xl bg-white p-5 ring-2 ring-amber-300" data-testid="land-offer">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-700">{tr('land_offer')} −{Math.round(LAND_CELL_DISCOUNT * 100)}%</p>
              <h3 className="font-display mt-1 text-xl font-bold">{plot.name[lang]}</h3>
              <p className="text-sm text-navy-900/60">{tr('zone')}: {ZONE_LABEL[plot.zone][lang]}</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-amber-600">{pending.price}</span>
                <span className="text-sm text-navy-900/40 line-through">{plot.price}</span>
                <span className="text-sm text-navy-900/50">{tr('coins').toLowerCase()}</span>
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={async () => { const r = await call({ type: 'buy', plotId: plot.id }); if (!r.ok) setErr(errText(r.error)) }}
                  disabled={state.coins < pending.price}
                  className="rounded-xl bg-navy-900 px-5 py-2.5 font-bold text-white hover:bg-royal disabled:opacity-40"
                  data-testid="buy-offer"
                >
                  {tr('buy')}
                </button>
                <button onClick={skip} className="rounded-xl bg-mist px-5 py-2.5 font-semibold hover:bg-[#eceef7]">{tr('skip')}</button>
              </div>
              {state.coins < pending.price && <p className="mt-2 text-sm text-rose-700">{errText('not_enough_coins')}</p>}
            </div>
          )
        })()}

        {card?.kind === 'challenge' && (
          <div className="fade-up rounded-3xl bg-white p-5 ring-2 ring-rose-200">
            <ChallengeCard key={card.challengeId} id={card.challengeId} onDone={closeCard} onAnswered={() => setHeld(card)} compact />
          </div>
        )}

        {card?.kind === 'learning' && (
          <LearningCell key={`${card.lessonId}-${card.q}`} lessonId={card.lessonId} q={card.q} onAnswered={() => setHeld(card)} onDone={closeCard} />
        )}

        {!last && !pending && !card && state.moves > 0 && (
          <div className="rounded-3xl bg-white p-6 ring-1 ring-navy-900/5">
            <h3 className="font-display text-lg font-bold">{tr('tab_board')}</h3>
            <ul className="mt-3 space-y-2 text-sm text-navy-900/70">
              {(Object.keys(CELL_STYLE) as CellType[]).filter((k) => k !== 'start').map((k) => {
                const I = ICON[k]
                return <li key={k} className="flex items-center gap-2"><I size={16} style={{ color: CELL_STYLE[k].color }} /> {CELL_STYLE[k].label[lang]}</li>
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}

function LearningCell({ lessonId, q, onAnswered, onDone }: { lessonId: string; q: number; onAnswered: () => void; onDone: () => void }) {
  const { call, tr } = useCity(false)
  const lesson = getLesson(lessonId)
  const [ans, setAns] = useState<NonNullable<Result['answer']> | null>(null)
  const [busy, setBusy] = useState(false)
  const qq = lesson?.quiz[q]
  if (!lesson || !qq) return null
  const choose = async (i: number) => {
    setBusy(true)
    const r = await call({ type: 'answerLearning', option: i })
    setBusy(false)
    if (r.ok && r.result.answer) {
      onAnswered()
      setAns(r.result.answer)
    }
  }
  return (
    <div className="fade-up rounded-3xl bg-white p-5 ring-2 ring-green-200" data-testid="learning-cell">
      <p className="text-xs font-bold uppercase tracking-wide text-green-700">{tr('learning_q')}</p>
      <p className="mt-1 text-sm text-navy-900/50">{lesson.title}</p>
      <p className="mt-3 font-semibold">{qq.q}</p>
      <div className="mt-3 grid gap-2">
        {qq.options.map((o, i) => {
          const st = !ans ? 'idle' : i === ans.correctOption ? 'correct' : i === ans.option ? 'wrong' : 'dim'
          const cls = { idle: 'bg-white ring-navy-900/10 hover:ring-2 hover:ring-green-500', correct: 'bg-lime/40 ring-2 ring-lime-dark', wrong: 'bg-rose-100 ring-2 ring-rose-400', dim: 'bg-white/60 text-navy-900/45 ring-navy-900/5' }[st]
          return (
            <button key={o} disabled={busy || !!ans} onClick={() => choose(i)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-left text-sm ring-1 ${cls}`}>
              {st === 'correct' && <CheckCircle2 size={16} className="shrink-0 text-lime-dark" />}
              {st === 'wrong' && <XCircle size={16} className="shrink-0 text-rose-500" />}
              {o}
            </button>
          )
        })}
      </div>
      {ans && (
        <div className={`mt-3 rounded-xl p-3 text-sm ${ans.correct ? 'bg-lime/20' : 'bg-rose-50'}`}>
          <b>{ans.correct ? tr('correct') : tr('wrong')}</b> {ans.feedback}
          {!ans.correct && <Link to={`/lesson/${lesson.id}`} className="mt-2 block font-semibold text-royal hover:underline">{tr('related_lesson')} →</Link>}
          <button onClick={onDone} className="mt-3 block rounded-xl bg-navy-900 px-5 py-2 font-bold text-white hover:bg-royal" data-testid="learning-continue">{tr('continue')}</button>
        </div>
      )}
    </div>
  )
}
