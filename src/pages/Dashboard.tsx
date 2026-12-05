import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, BookOpenCheck, Bot, Camera, CheckCircle2, Eye, Footprints, MessageCircleWarning,
  PlayCircle, RotateCcw, Send, ShoppingBag, Sparkles, Timer, FileWarning,
} from 'lucide-react'
import Mascot from '../components/Mascot'
import CategoryIcon from '../components/CategoryIcon'
import { categories } from '../data/categories'
import { lessons, getLesson, lessonsByCategory } from '../data/lessons'
import { useI18n } from '../lib/i18n'
import { useProgress } from '../lib/progress'

const scenarios = [
  { lesson: 'photo-without-consent', icon: Camera, color: '#0ea5e9', text: { kk: 'Біреу сенің фотоңды рұқсатсыз жариялады.', ru: 'Кто-то опубликовал твоё фото без разрешения.', en: 'Someone posted your photo without permission.' } },
  { lesson: 'defective-goods', icon: ShoppingBag, color: '#ff7a59', text: { kk: 'Интернет-дүкен сапасыз тауар үшін ақшаны қайтармады.', ru: 'Интернет-магазин не вернул деньги за брак.', en: 'An online shop refused a refund for a faulty item.' } },
  { lesson: 'bullying', icon: MessageCircleWarning, color: '#16a34a', text: { kk: 'Әлеуметтік желіде кибербуллингке тап болдың.', ru: 'Ты столкнулся с кибербуллингом в соцсетях.', en: 'You are facing cyberbullying online.' } },
  { lesson: 'employment-contract', icon: FileWarning, color: '#d97706', text: { kk: 'Жұмыс беруші еңбек шартысыз жұмыс ұсынды.', ru: 'Работодатель предлагает работу без договора.', en: 'An employer offers work without a contract.' } },
]

export default function Dashboard() {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const progress = useProgress()
  const [q, setQ] = useState('')

  const doneCount = Object.keys(progress.completed).filter((id) => getLesson(id)).length
  const last = progress.lastOpened ? getLesson(progress.lastOpened) : undefined
  const next = progress.nextLesson ? getLesson(progress.nextLesson) : undefined

  const ask = (e: FormEvent) => {
    e.preventDefault()
    nav(`/assistant${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  return (
    <div>
      {/* ───── HERO ───── */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="grid-bg absolute inset-0" />
        <div className="absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-royal/40 blur-[120px]" />
        <div className="absolute -right-20 bottom-0 h-[360px] w-[360px] rounded-full bg-sky/20 blur-[120px]" />
        {/* mountain silhouette */}
        <svg className="absolute bottom-0 left-0 w-full text-navy-900" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0 160 L0 120 L180 60 L300 110 L470 20 L620 100 L780 40 L930 105 L1100 30 L1260 95 L1440 50 L1440 160 Z" />
          <path fill="#f5f6fb" d="M0 160 L0 150 L1440 150 L1440 160 Z" />
        </svg>

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-28 pt-12 sm:px-6 md:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-36">
          <div className="fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-lime">
              <Sparkles size={14} /> {t('hero_badge')}
            </span>
            <h1 className="font-display mt-6 text-4xl font-extrabold leading-[1.1] sm:text-5xl xl:text-6xl">
              {lang === 'kk' ? (
                <>Құқығыңды біл.<br /><span className="bg-gradient-to-r from-lime to-[#7ef0c0] bg-clip-text text-transparent">Өз шыңыңа жет.</span></>
              ) : (
                t('hero_title')
              )}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{t('hero_sub')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/theory" className="group inline-flex items-center gap-2 rounded-2xl bg-lime px-6 py-3.5 font-bold text-navy-950 shadow-[0_10px_30px_-10px_rgba(198,244,50,.7)] transition hover:-translate-y-0.5 hover:bg-[#d4ff4a]">
                {t('hero_cta')} <ArrowRight size={18} className="transition group-hover:translate-x-1" />
              </Link>
              <button
                onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                {t('hero_cta2')}
              </button>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                [lessons.length, t('stat_lessons')],
                [categories.length, t('stat_categories')],
                ['100%', t('stat_sources')],
              ].map(([n, l]) => (
                <div key={String(l)}>
                  <dt className="font-display text-2xl font-bold text-white">{n}</dt>
                  <dd className="text-xs text-white/60">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-x-6 bottom-4 top-16 rounded-[48px] bg-gradient-to-b from-royal/50 to-violet/10 ring-1 ring-white/10" />
            <Mascot pose="welcome" className="animate-float relative mx-auto w-[88%]" />
            <div className="absolute -left-2 top-24 hidden rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-navy-900 shadow-xl sm:block">
              <span className="text-royal">Сәлем!</span> Бірге үйренейік
            </div>
            <div className="absolute -right-2 bottom-16 hidden items-center gap-2 rounded-2xl bg-navy-800/90 px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/10 sm:flex">
              <CheckCircle2 size={18} className="text-lime" /> adilet.zan.kz
            </div>
          </div>
        </div>
      </section>

      {/* ───── WHY ───── */}
      <section id="about" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6">
        <SectionHead title={t('why_title')} sub={t('why_sub')} />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: BookOpenCheck, t: t('why1_t'), d: t('why1_d'), c: '#6d3df5', bg: '#efe9ff', n: '01' },
            { icon: Eye, t: t('why2_t'), d: t('why2_d'), c: '#0ea5e9', bg: '#e3f5fd', n: '02' },
            { icon: Footprints, t: t('why3_t'), d: t('why3_d'), c: '#65a30d', bg: '#f1fbd6', n: '03' },
          ].map((x) => (
            <div key={x.n} className="relative overflow-hidden rounded-3xl bg-white p-7 shadow-[0_2px_20px_-8px_rgba(13,18,51,.15)] ring-1 ring-navy-900/5">
              <span className="font-display absolute right-6 top-4 text-6xl font-extrabold" style={{ color: x.bg }}>{x.n}</span>
              <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: x.bg, color: x.c }}>
                <x.icon size={28} />
              </span>
              <h3 className="font-display relative mt-5 text-xl font-bold">{x.t}</h3>
              <p className="relative mt-2 text-navy-900/70">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── EXPLORE ───── */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <SectionHead title={t('explore_title')} sub={t('explore_sub')} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => {
            const n = lessonsByCategory(c.id).length
            return (
              <Link
                key={c.id}
                to={`/theory/${c.id}`}
                className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white p-6 shadow-[0_2px_20px_-8px_rgba(13,18,51,.15)] ring-1 ring-navy-900/5 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-15px_rgba(13,18,51,.25)] ${i === 0 ? 'lg:col-span-2 lg:row-span-1' : ''}`}
              >
                <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-60 transition group-hover:scale-125" style={{ background: c.soft }} />
                <div className="relative flex items-start justify-between">
                  <CategoryIcon cat={c} />
                  <span className="font-display text-sm font-bold text-navy-900/25">{c.num}</span>
                </div>
                <h3 className="font-display relative mt-5 text-lg font-bold leading-snug">{c.title[lang]}</h3>
                <p className="relative mt-2 flex-1 text-sm text-navy-900/65">{c.desc[lang]}</p>
                <div className="relative mt-5 flex items-center justify-between">
                  <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: c.soft, color: c.color }}>
                    {n} {t('lessons_count')}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-white transition group-hover:bg-royal">
                    <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ───── WHY IT MATTERS ───── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead title={t('matters_title')} sub={t('matters_sub')} />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {scenarios.map((s) => {
            const l = getLesson(s.lesson)!
            return (
              <Link key={s.lesson} to={`/lesson/${s.lesson}`} className="group flex items-center gap-5 rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 transition hover:ring-2" style={{ ['--tw-ring-color' as string]: s.color }}>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: s.color }}>
                  <s.icon size={26} />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold leading-snug">«{s.text[lang]}»</span>
                  <span className="mt-1 block text-sm text-navy-900/55">→ {l.title}</span>
                </span>
                <ArrowRight className="shrink-0 text-navy-900/30 transition group-hover:translate-x-1 group-hover:text-navy-900" size={20} />
              </Link>
            )
          })}
        </div>
      </section>

      {/* ───── CONTINUE + AI + FOCUS ───── */}
      <section className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
        {/* continue */}
        <div className="rounded-3xl bg-white p-7 ring-1 ring-navy-900/5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{t('continue_title')}</h2>
            {doneCount > 0 && (
              <button onClick={progress.reset} className="flex items-center gap-1 text-xs font-semibold text-navy-900/50 hover:text-coral" title="Reset">
                <RotateCcw size={14} /> reset
              </button>
            )}
          </div>
          <div className="mt-6 flex items-center gap-6">
            <ProgressRing value={progress.percent} />
            <div>
              <p className="text-sm text-navy-900/60">{t('progress')}</p>
              <p className="font-display text-2xl font-bold">{doneCount} / {lessons.length}</p>
              <p className="text-sm text-navy-900/60">{t('completed')}</p>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {last ? (
              <LessonRow label={t('last_opened')} id={last.id} title={last.title} done={!!progress.completed[last.id]} />
            ) : (
              <p className="rounded-2xl bg-mist p-4 text-sm text-navy-900/70">{t('nothing_yet')}</p>
            )}
            {next ? (
              <LessonRow label={t('next_lesson')} id={next.id} title={next.title} done={false} highlight />
            ) : (
              <p className="rounded-2xl bg-lime/30 p-4 text-sm font-semibold">{t('all_done')}</p>
            )}
          </div>
        </div>

        <div className="grid gap-5">
          {/* AI */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-royal to-[#3b1ca8] p-7 text-white">
            <div className="absolute -right-6 -top-6 w-36 opacity-95">
              <Mascot pose="thinking" className="w-full" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"><Bot size={14} /> {t('nav_ai')}</span>
            <h2 className="font-display mt-4 max-w-[70%] text-xl font-bold leading-snug">{t('ai_title')}</h2>
            <p className="mt-2 max-w-[75%] text-sm text-white/75">{t('ai_sub')}</p>
            <form onSubmit={ask} className="mt-5 flex gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('ai_placeholder')}
                className="min-w-0 flex-1 rounded-2xl bg-white px-4 py-3 text-navy-900 placeholder:text-navy-900/40 focus:outline-none focus:ring-4 focus:ring-lime/60"
                aria-label={t('ai_title')}
              />
              <button className="flex items-center gap-2 rounded-2xl bg-lime px-4 font-bold text-navy-950 hover:bg-[#d4ff4a]" type="submit">
                <Send size={18} /> <span className="hidden sm:inline">{t('ask')}</span>
              </button>
            </form>
          </div>
          {/* Focus */}
          <Link to="/focus" className="group flex items-center gap-5 rounded-3xl bg-navy-900 p-7 text-white transition hover:bg-navy-800">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-sky/20 text-sky">
              <Timer size={30} />
            </span>
            <span className="flex-1">
              <span className="block text-xs font-bold uppercase tracking-wider text-sky">Focus Room</span>
              <span className="font-display mt-1 block text-lg font-bold leading-snug">{t('focus_title')}</span>
            </span>
            <span className="hidden items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-semibold sm:flex group-hover:bg-lime group-hover:text-navy-950">
              <PlayCircle size={18} /> {t('focus_cta')}
            </span>
          </Link>
        </div>
      </section>
    </div>
  )
}

function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-3xl font-bold sm:text-4xl">{title}</h2>
      <p className="mt-3 text-lg text-navy-900/65">{sub}</p>
    </div>
  )
}

function ProgressRing({ value }: { value: number }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" role="img" aria-label={`${value}%`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="#eef0f7" strokeWidth="9" />
      <circle cx="40" cy="40" r={r} fill="none" stroke="#6d3df5" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} style={{ transition: 'stroke-dashoffset .6s' }} />
      <text x="40" y="40" textAnchor="middle" dominantBaseline="central" transform="rotate(90 40 40)" className="font-display" fontSize="16" fontWeight="700" fill="#0d1233">{value}%</text>
    </svg>
  )
}

function LessonRow({ label, id, title, done, highlight }: { label: string; id: string; title: string; done: boolean; highlight?: boolean }) {
  return (
    <Link to={`/lesson/${id}`} className={`group flex items-center gap-4 rounded-2xl p-4 transition ${highlight ? 'bg-royal/8 hover:bg-royal/12' : 'bg-mist hover:bg-[#eceef7]'}`}>
      <span className="flex-1">
        <span className="block text-xs font-bold uppercase tracking-wide text-navy-900/45">{label}</span>
        <span className="mt-0.5 block font-semibold leading-snug">{title}</span>
      </span>
      {done ? <CheckCircle2 className="text-lime-dark" /> : <ArrowRight className="text-royal transition group-hover:translate-x-1" size={20} />}
    </Link>
  )
}
