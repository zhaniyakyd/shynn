import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, BookOpen, CheckCircle2, Clock, ExternalLink, Lightbulb,
  ListChecks, MapPin, RotateCcw, Scale, ShieldQuestion, Sparkles, XCircle, Landmark, Building2, Coins,
} from 'lucide-react'
import CategoryIcon from '../components/CategoryIcon'
import Mascot from '../components/Mascot'
import { getCategory } from '../data/categories'
import { getLesson, lessons, type LawRef, type Lesson as L } from '../data/lessons'
import { useI18n } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { useCity } from '../lib/city'
import { REWARDS, QUIZ_PASS_RATIO } from '../game/config'

const sections = [
  { id: 'intro', label: 'Кіріспе', icon: BookOpen },
  { id: 'situation', label: 'Өмірлік жағдай', icon: MapPin },
  { id: 'rights', label: 'Құқығыңды біл', icon: ShieldQuestion },
  { id: 'law', label: 'Заң не дейді?', icon: Scale },
  { id: 'actions', label: 'Не істей аласың?', icon: ListChecks },
  { id: 'myths', label: 'Қате түсініктер', icon: Lightbulb },
  { id: 'quiz', label: 'Білімді тексер', icon: Sparkles },
  { id: 'sources', label: 'Ресми дереккөздер', icon: Landmark },
]

export default function Lesson() {
  const { id } = useParams()
  const lesson = id ? getLesson(id) : undefined
  const { markOpened } = useProgress()
  const { t, lang } = useI18n()
  const { report } = useCity(false)

  useEffect(() => {
    if (lesson) {
      markOpened(lesson.id)
      window.scrollTo({ top: 0 })
      // My City: start the server-side reading timer for the lecture reward
      void report({ type: 'lectureOpen', lessonId: lesson.id })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id])

  if (!lesson) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Mascot pose="thinking" className="mx-auto w-40" />
        <h1 className="font-display mt-6 text-2xl font-bold">404</h1>
        <Link to="/theory" className="mt-4 inline-block font-semibold text-royal">← {t('theory_title')}</Link>
      </div>
    )
  }

  const cat = getCategory(lesson.category)!
  const idx = lessons.findIndex((l) => l.id === lesson.id)
  const next = lessons[idx + 1]
  const uniqueSources = Array.from(new Map(lesson.law.map((l) => [l.law + l.url, l])).values())

  return (
    <div>
      {/* header */}
      <div style={{ background: cat.soft }}>
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6">
          <Link to={`/theory/${cat.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900/60 hover:text-navy-900">
            <ArrowLeft size={16} /> {cat.title[lang]}
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <CategoryIcon cat={cat} size="sm" />
            <span className="text-sm font-bold" style={{ color: cat.color }}>{cat.num} · {cat.title[lang]}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-navy-900/60"><Clock size={13} /> {lesson.minutes} {t('min')}</span>
            {lesson.age !== 'all' && <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-navy-900/60">{lesson.age} жас</span>}
          </div>
          <h1 className="font-display mt-4 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">{lesson.title}</h1>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[220px_1fr]">
        {/* side nav */}
        <aside className="hidden lg:block">
          <nav className="sticky top-24 space-y-1">
            {sections.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-navy-900/60 hover:bg-white hover:text-navy-900">
                <span className="font-display w-5 text-xs text-navy-900/30">{i + 1}</span> {s.label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="min-w-0 space-y-6">
          <Block n={1} s={sections[0]}>
            <p className="text-lg leading-relaxed">{lesson.intro}</p>
          </Block>

          <Block n={2} s={sections[1]}>
            <div className="flex gap-4 rounded-2xl border-l-4 bg-mist p-5" style={{ borderColor: cat.color }}>
              <p className="text-lg leading-relaxed">{lesson.situation}</p>
            </div>
          </Block>

          <Block n={3} s={sections[2]}>
            <ul className="space-y-3">
              {lesson.rights.map((r) => (
                <li key={r} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 shrink-0" size={20} style={{ color: cat.color }} />
                  <span className="leading-relaxed">{r}</span>
                </li>
              ))}
            </ul>
          </Block>

          <Block n={4} s={sections[3]}>
            <div className="grid gap-4">
              {lesson.law.map((l) => <LawCard key={l.article + l.law} law={l} />)}
            </div>
            <p className="mt-4 text-sm text-navy-900/55">
              Жоғарыдағылар — заң нормасының қысқаша түсіндірмесі, ресми мәтіннің дәйексөзі емес. Нақты мәтінді ресми дереккөзден оқы.
            </p>
          </Block>

          <Block n={5} s={sections[4]}>
            <ol className="space-y-3">
              {lesson.actions.map((a, i) => (
                <li key={a} className="flex gap-4">
                  <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{i + 1}</span>
                  <span className="pt-1 leading-relaxed">{a}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Бұл — жалпы ұсыныстар, заң талабы емес. Нақты жағдайда заңгермен ақылдас.</p>
          </Block>

          <Block n={6} s={sections[5]}>
            <div className="grid gap-4 md:grid-cols-2">
              {lesson.myths.map((m) => (
                <div key={m.myth} className="rounded-2xl ring-1 ring-navy-900/8">
                  <p className="flex gap-2 rounded-t-2xl bg-rose-50 p-4 font-semibold text-rose-900"><XCircle className="shrink-0" size={20} /> {m.myth}</p>
                  <p className="flex gap-2 p-4 text-navy-900/80"><CheckCircle2 className="shrink-0 text-lime-dark" size={20} /> {m.fact}</p>
                </div>
              ))}
            </div>
          </Block>

          <Block n={7} s={sections[6]}>
            <LectureReward lessonId={lesson.id} />
            <Quiz lesson={lesson} key={lesson.id} />
          </Block>

          <Block n={8} s={sections[7]}>
            <ul className="space-y-2">
              {uniqueSources.map((l) => (
                <li key={l.url + l.law}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 text-royal hover:underline">
                    <ExternalLink size={16} className="mt-1 shrink-0" /> <span>{l.law}</span>
                  </a>
                </li>
              ))}
              <li>
                <a href="https://adilet.zan.kz/kaz" target="_blank" rel="noreferrer" className="flex items-start gap-2 text-royal hover:underline">
                  <ExternalLink size={16} className="mt-1 shrink-0" /> «Әділет» ақпараттық-құқықтық жүйесі
                </a>
              </li>
            </ul>
          </Block>

          {next && (
            <Link to={`/lesson/${next.id}`} className="group flex items-center justify-between rounded-3xl bg-navy-900 p-6 text-white hover:bg-navy-800">
              <span>
                <span className="text-xs font-bold uppercase tracking-wider text-lime">Келесі сабақ</span>
                <span className="font-display mt-1 block text-lg font-bold">{next.title}</span>
              </span>
              <ArrowRight className="shrink-0 transition group-hover:translate-x-1" />
            </Link>
          )}
        </article>
      </div>
    </div>
  )
}

function Block({ n, s, children }: { n: number; s: (typeof sections)[number]; children: ReactNode }) {
  return (
    <section id={s.id} className="scroll-mt-24 rounded-3xl bg-white p-6 ring-1 ring-navy-900/5 sm:p-8">
      <h2 className="font-display mb-5 flex items-center gap-3 text-xl font-bold">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-royal"><s.icon size={18} /></span>
        <span className="text-navy-900/30">{n}.</span> {s.label}
      </h2>
      {children}
    </section>
  )
}

function LawCard({ law }: { law: LawRef }) {
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-royal/20">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-900 px-5 py-3 text-white">
        <span className="flex items-center gap-2 font-display text-sm font-bold"><Scale size={16} className="text-lime" /> {law.article}</span>
        {law.verifiedAt ? (
          <span className="flex items-center gap-1 text-xs text-lime"><BadgeCheck size={14} /> Тексерілді: {formatDate(law.verifiedAt)}</span>
        ) : (
          <span className="flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-navy-950"><AlertTriangle size={13} /> Тексеруді қажет етеді</span>
        )}
      </div>
      <div className="bg-royal/[0.04] p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-900/45">Заң атауы</p>
        <p className="mt-1 font-semibold">{law.law}</p>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-navy-900/45">Қысқаша түсіндірме</p>
        <p className="mt-1 leading-relaxed">{law.summary}</p>
        <a href={law.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-royal px-4 py-2 text-sm font-semibold text-white hover:bg-royal-dark">
          Ресми дереккөзді ашу <ExternalLink size={14} />
        </a>
      </div>
    </div>
  )
}

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

function Quiz({ lesson }: { lesson: L }) {
  const { markCompleted, completed } = useProgress()
  const { report, tr } = useCity(false)
  const [answers, setAnswers] = useState<(number | null)[]>(() => lesson.quiz.map(() => null))
  const [cityMsg, setCityMsg] = useState<string | null>(null)
  const finished = answers.every((a) => a !== null)
  const score = answers.filter((a, i) => a === lesson.quiz[i].correct).length

  useEffect(() => {
    if (finished) {
      markCompleted(lesson.id, score, lesson.quiz.length)
      // My City: the server re-grades the submitted answers and grants coins at most once
      void report({ type: 'quiz', lessonId: lesson.id, answers: answers as number[] }).then((r) => {
        if (!r.ok) return setCityMsg(null)
        const coins = r.result.granted.reduce((a, g) => a + g.coins, 0)
        if (coins > 0) setCityMsg(`${tr('city_reward')}: +${coins} ${tr('coins').toLowerCase()}`)
        else if (r.result.quiz && !r.result.quiz.passed) setCityMsg(`${tr('city_reward')}: ≥${Math.round(QUIZ_PASS_RATIO * 100)}% → +${REWARDS.quizPass.coins}`)
        else setCityMsg(null)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  const prev = completed[lesson.id]

  return (
    <div className="space-y-6">
      {prev && !finished && (
        <p className="rounded-xl bg-lime/25 p-3 text-sm font-semibold">Бұл сабақ аяқталған: соңғы нәтиже {prev.score}/{prev.total}. Қайта тапсыруға болады.</p>
      )}
      {lesson.quiz.map((q, qi) => {
        const a = answers[qi]
        return (
          <fieldset key={q.q} className="rounded-2xl bg-mist p-5">
            <legend className="sr-only">{q.q}</legend>
            <p className="font-semibold"><span className="text-royal">{qi + 1}.</span> {q.q}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, oi) => {
                const chosen = a === oi
                const isCorrect = oi === q.correct
                const state = a === null ? 'idle' : isCorrect ? 'correct' : chosen ? 'wrong' : 'dim'
                const cls = {
                  idle: 'bg-white ring-navy-900/10 hover:ring-royal hover:ring-2',
                  correct: 'bg-lime/40 ring-lime-dark ring-2',
                  wrong: 'bg-rose-100 ring-rose-400 ring-2',
                  dim: 'bg-white/60 ring-navy-900/5 text-navy-900/50',
                }[state]
                return (
                  <button
                    key={o}
                    disabled={a !== null}
                    onClick={() => setAnswers((arr) => arr.map((x, i) => (i === qi ? oi : x)))}
                    className={`flex min-h-12 items-center gap-2 rounded-xl px-4 py-3 text-left ring-1 transition ${cls}`}
                  >
                    {state === 'correct' && <CheckCircle2 size={18} className="shrink-0 text-lime-dark" />}
                    {state === 'wrong' && <XCircle size={18} className="shrink-0 text-rose-500" />}
                    {o}
                  </button>
                )
              })}
            </div>
            {a !== null && (
              <p className={`mt-4 rounded-xl p-3 text-sm ${a === q.correct ? 'bg-lime/20' : 'bg-rose-50'}`}>
                <b>{a === q.correct ? 'Дұрыс!' : 'Қате.'}</b> {q.explain}
              </p>
            )}
          </fieldset>
        )
      })}

      {finished && (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-navy-900 p-6 text-center text-white sm:flex-row sm:text-left">
          <Mascot pose={score === lesson.quiz.length ? 'welcome' : 'thinking'} className="w-24 shrink-0" />
          <div className="flex-1">
            <p className="font-display text-2xl font-bold">{score} / {lesson.quiz.length}</p>
            <p className="text-white/70">{score === lesson.quiz.length ? 'Керемет! Сабақ аяқталды.' : 'Сабақ аяқталды. Қателерді қарап, қайта тапсырып көр.'}</p>
            {cityMsg && (
              <Link to="/city" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-bold text-navy-950" data-testid="quiz-city-reward">
                <Building2 size={13} /> {cityMsg}
              </Link>
            )}
          </div>
          <button onClick={() => { setCityMsg(null); setAnswers(lesson.quiz.map(() => null)) }} className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 font-semibold hover:bg-white/20">
            <RotateCcw size={16} /> Қайта тапсыру
          </button>
        </div>
      )}
    </div>
  )
}

/** My City: reward for reading the lesson (server checks the time since the lesson was opened). */
function LectureReward({ lessonId }: { lessonId: string }) {
  const { state, report, tr } = useCity(false)
  const [wait, setWait] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const claimed = !!state?.claimed[`lecture:${lessonId}`]
  const claim = async () => {
    setBusy(true)
    const r = await report({ type: 'lectureDone', lessonId })
    setBusy(false)
    setWait(r.ok && r.result.lecture ? r.result.lecture.secondsLeft : null)
  }
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-navy-900/[0.04] p-4" data-testid="lecture-reward">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-lime"><Building2 size={18} /></span>
      <span className="min-w-0 flex-1 text-sm">
        <b className="block">{tr('title')}</b>
        {claimed ? (
          <span className="text-lime-dark">{tr('lecture_claimed')} ✓</span>
        ) : wait ? (
          <span className="text-navy-900/60">{tr('lecture_wait')} {wait} {tr('sec')}</span>
        ) : (
          <span className="flex items-center gap-1 text-navy-900/60"><Coins size={13} className="text-amber-500" /> +{REWARDS.lecture.coins} · +{REWARDS.quizPass.coins} ({Math.round(QUIZ_PASS_RATIO * 100)}%+)</span>
        )}
      </span>
      {!claimed && (
        <button onClick={claim} disabled={busy} className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-royal disabled:opacity-50" data-testid="lecture-claim">
          {tr('lecture_claim')}
        </button>
      )}
    </div>
  )
}
