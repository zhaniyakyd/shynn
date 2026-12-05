import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BadgeCheck, BookOpen, CheckCircle2, ExternalLink, Lock, RotateCcw, Scale, XCircle } from 'lucide-react'
import { getChallenge, publicChallenge, resolveLaw, TOPIC_LABEL } from '../../game/challenges'
import { reqStatus, type CityState, type Result } from '../../game/engine'
import type { Requirement } from '../../game/buildings'
import { getLesson } from '../../data/lessons'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'

// ───────── Dice ─────────
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
}
export function Die({ value, rolling }: { value: number; rolling: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={`h-14 w-14 drop-shadow-lg sm:h-16 sm:w-16 ${rolling ? 'die-roll' : 'die-land'}`} aria-label={String(value)} role="img">
      <rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="#0d1233" strokeOpacity=".12" strokeWidth="3" />
      {PIPS[value]?.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8.5" fill={value === 1 ? '#e11d48' : '#0d1233'} />)}
    </svg>
  )
}

// ───────── Requirements ─────────
export function ReqList({ state, req }: { state: CityState; req: Requirement }) {
  const { tr } = useCity(false)
  const rs = reqStatus(state, req)
  if (!req.lessons?.length && !req.anyLessons && !req.challenges) return null
  return (
    <ul className="space-y-1 text-xs">
      {(req.lessons ?? []).map((id) => {
        const done = !rs.missingLessons.includes(id)
        const l = getLesson(id)
        return (
          <li key={id} className={`flex items-start gap-1.5 ${done ? 'text-lime-dark' : 'text-navy-900/70'}`}>
            {done ? <CheckCircle2 size={14} className="mt-px shrink-0" /> : <Lock size={14} className="mt-px shrink-0" />}
            <span>
              {tr('need_lesson')}{' '}
              <Link to={`/lesson/${id}`} className="font-semibold text-royal hover:underline">{l?.title ?? id}</Link>
            </span>
          </li>
        )
      })}
      {rs.anyLessons && (
        <li className={`flex items-center gap-1.5 ${rs.anyLessons.have >= rs.anyLessons.need ? 'text-lime-dark' : 'text-navy-900/70'}`}>
          {rs.anyLessons.have >= rs.anyLessons.need ? <CheckCircle2 size={14} /> : <Lock size={14} />}
          {tr('need_any')}: {Math.min(rs.anyLessons.have, rs.anyLessons.need)}/{rs.anyLessons.need}
        </li>
      )}
      {rs.challenges && (
        <li className={`flex items-center gap-1.5 ${rs.challenges.have >= rs.challenges.need ? 'text-lime-dark' : 'text-navy-900/70'}`}>
          {rs.challenges.have >= rs.challenges.need ? <CheckCircle2 size={14} /> : <Lock size={14} />}
          {tr('need_ch')}: {Math.min(rs.challenges.have, rs.challenges.need)}/{rs.challenges.need}
        </li>
      )}
    </ul>
  )
}

// ───────── Legal Challenge card ─────────
type Answer = NonNullable<Result['answer']>

export function ChallengeCard({ id, onDone, onAnswered, compact }: { id: string; onDone?: () => void; onAnswered?: () => void; compact?: boolean }) {
  const { call, state, tr, errText } = useCity(false)
  const { lang } = useI18n()
  const c = getChallenge(id)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  if (!c || !state) return null
  const pub = publicChallenge(c)
  const topic = TOPIC_LABEL[c.topic]
  const wasSolved = !!state.ch[c.id]?.solved

  const choose = async (opt: number) => {
    setBusy(true)
    setErr(null)
    const r = await call({ type: 'answerChallenge', challengeId: c.id, option: opt })
    setBusy(false)
    if (r.ok && r.result.answer) {
      onAnswered?.()
      setAnswer(r.result.answer)
    } else if (!r.ok) setErr(errText(r.error))
  }

  const law = answer?.correct ? resolveLaw(c) : []
  const lesson = getLesson(c.lessonId)

  return (
    <div className="space-y-4" data-testid="challenge-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full px-2.5 py-1 text-xs font-bold text-white" style={{ background: topic.color }}>{topic[lang]}</span>
        {wasSolved && !answer && <span className="flex items-center gap-1 rounded-full bg-lime/30 px-2.5 py-1 text-xs font-bold"><CheckCircle2 size={13} /> {tr('solved')}</span>}
      </div>
      <h3 className={`font-display font-bold leading-snug ${compact ? 'text-lg' : 'text-xl'}`}>{pub.title}</h3>
      <p className="rounded-2xl border-l-4 bg-mist p-4 leading-relaxed" style={{ borderColor: topic.color }}>{pub.situation}</p>
      {tr('content_note') && <p className="text-xs text-navy-900/50">{tr('content_note')}</p>}

      <div className="grid gap-2">
        {pub.options.map((o, i) => {
          const chosen = answer?.option === i
          const state2 = !answer ? 'idle' : chosen ? (answer.correct ? 'correct' : 'wrong') : answer.correct ? 'dim' : 'idle-dim'
          const cls = {
            idle: 'bg-white ring-navy-900/10 hover:ring-2 hover:ring-royal',
            'idle-dim': 'bg-white/70 ring-navy-900/5 text-navy-900/50',
            correct: 'bg-lime/40 ring-2 ring-lime-dark',
            wrong: 'bg-rose-100 ring-2 ring-rose-400',
            dim: 'bg-white/60 ring-navy-900/5 text-navy-900/45',
          }[state2]
          return (
            <button
              key={i}
              disabled={busy || !!answer}
              onClick={() => choose(i)}
              className={`flex min-h-12 items-start gap-3 rounded-xl px-4 py-3 text-left text-sm ring-1 transition sm:text-base ${cls}`}
            >
              <span className="font-display mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-navy-900/5 text-xs font-bold">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1">{o}</span>
              {state2 === 'correct' && <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-lime-dark" />}
              {state2 === 'wrong' && <XCircle size={18} className="mt-0.5 shrink-0 text-rose-500" />}
            </button>
          )
        })}
      </div>
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}

      {answer && (
        <div className={`fade-up space-y-3 rounded-2xl p-4 ${answer.correct ? 'bg-lime/20' : 'bg-rose-50'}`}>
          <p className="text-sm leading-relaxed"><b>{answer.correct ? tr('correct') : tr('wrong')}</b> {answer.feedback}</p>
          {!answer.correct && (
            <>
              {answer.stabilityLost > 0 && (
                <p className="flex items-center gap-2 text-xs font-semibold text-rose-700"><AlertTriangle size={14} /> {tr('stability_lost')}: −{answer.stabilityLost}%</p>
              )}
              {answer.mission && <p className="text-xs text-navy-900/70">{tr('mission_added')}</p>}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setAnswer(null)} className="flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-royal">
                  <RotateCcw size={15} /> {tr('try_again')}
                </button>
                {lesson && (
                  <Link to={`/lesson/${lesson.id}`} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-royal">
                    <BookOpen size={15} /> {tr('related_lesson')}
                  </Link>
                )}
                {onDone && <button onClick={onDone} className="rounded-xl px-4 py-2 text-sm font-semibold text-navy-900/60 hover:text-navy-900">{tr('skip')}</button>}
              </div>
            </>
          )}
          {answer.correct && (
            <>
              {!answer.firstSolve && <p className="text-xs text-navy-900/60">{tr('already_solved')}</p>}
              {answer.principle && (
                <div className="rounded-xl bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-navy-900/45">{tr('principle')}</p>
                  <p className="mt-1 leading-relaxed">{answer.principle}</p>
                </div>
              )}
              {law.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-navy-900/45">{tr('source')}</p>
                  {law.map((l) => (
                    <div key={l.law + l.article} className="overflow-hidden rounded-xl ring-1 ring-royal/20">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-900 px-4 py-2 text-white">
                        <span className="flex items-center gap-2 text-sm font-bold"><Scale size={14} className="text-lime" /> {l.article}</span>
                        <span className="flex items-center gap-1 text-xs text-lime"><BadgeCheck size={13} /> {l.verifiedAt}</span>
                      </div>
                      <div className="bg-white p-3 text-sm">
                        <p className="font-semibold">{l.law}</p>
                        <p className="mt-1 text-navy-900/75">{l.summary}</p>
                        <a href={l.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 font-semibold text-royal hover:underline">
                          {tr('open_source')} <ExternalLink size={13} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-navy-900/50">{tr('disclaimer')}</p>
              {onDone && (
                <button onClick={onDone} className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-royal">{tr('continue')}</button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
