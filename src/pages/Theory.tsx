import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Search, CheckCircle2, Hourglass } from 'lucide-react'
import CategoryIcon from '../components/CategoryIcon'
import Mascot from '../components/Mascot'
import { categories, getCategory, type CategoryId } from '../data/categories'
import { lessons, type Lesson } from '../data/lessons'
import { useI18n } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { searchLessons } from '../lib/search'

export default function Theory() {
  const { catId } = useParams()
  const { t, lang } = useI18n()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<CategoryId | 'all'>((catId as CategoryId) ?? 'all')
  const activeCat = catId ? getCategory(catId) : undefined
  const effective = activeCat ? activeCat.id : filter

  const list = useMemo(() => {
    let base: Lesson[] = query.trim() ? searchLessons(query, 50).map((h) => h.lesson) : lessons
    if (query.trim() && base.length === 0) {
      const q = query.toLowerCase()
      base = lessons.filter((l) => l.title.toLowerCase().includes(q))
    }
    return effective === 'all' ? base : base.filter((l) => l.category === effective)
  }, [query, effective])

  if (catId && !activeCat) {
    return <NotFound />
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {activeCat ? (
        <div className="relative overflow-hidden rounded-[32px] p-8 sm:p-10" style={{ background: activeCat.soft }}>
          <Link to="/theory" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900/60 hover:text-navy-900">
            <ArrowLeft size={16} /> {t('theory_title')}
          </Link>
          <div className="mt-5 flex items-center gap-4">
            <CategoryIcon cat={activeCat} size="lg" />
            <div>
              <span className="font-display text-sm font-bold" style={{ color: activeCat.color }}>{activeCat.num}</span>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">{activeCat.title[lang]}</h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-lg text-navy-900/70">{activeCat.desc[lang]}</p>
          <Mascot pose="explaining" className="pointer-events-none absolute -bottom-8 right-4 hidden w-44 md:block" />
        </div>
      ) : (
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-4xl font-bold">{t('theory_title')}</h1>
            <p className="mt-3 max-w-2xl text-lg text-navy-900/65">{t('theory_sub')}</p>
          </div>
        </div>
      )}

      {t('content_lang_note') && <p className="mt-4 text-sm text-navy-900/55">{t('content_lang_note')}</p>}

      {/* search + filters */}
      <div className="mt-8 flex flex-col gap-4">
        <label className="relative block max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-900/40" size={20} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_ph')}
            className="w-full rounded-2xl bg-white py-3.5 pl-12 pr-4 ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-royal"
          />
        </label>
        {!activeCat && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip active={filter === 'all'} onClick={() => setFilter('all')} color="#0d1233">{t('all')}</Chip>
            {categories.map((c) => (
              <Chip key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)} color={c.color}>
                {c.title[lang]}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {/* lessons */}
      {list.length === 0 ? (
        <p className="mt-10 rounded-2xl bg-white p-6 text-navy-900/60">{t('no_results')}</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((l) => <LessonCard key={l.id} lesson={l} />)}
        </div>
      )}

      {/* coming soon */}
      {!query && (
        <div className="mt-12">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold"><Hourglass size={20} className="text-navy-900/40" /> {t('coming_soon')}</h2>
          <p className="mt-1 text-sm text-navy-900/55">{t('coming_note')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories
              .filter((c) => effective === 'all' || c.id === effective)
              .flatMap((c) => c.upcoming.map((u) => ({ u, c })))
              .map(({ u, c }) => (
                <span key={u} className="rounded-full border border-dashed px-3.5 py-1.5 text-sm text-navy-900/55" style={{ borderColor: c.color + '66' }}>
                  {u}
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Chip({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'text-white' : 'bg-white text-navy-900/70 ring-1 ring-navy-900/10 hover:ring-navy-900/30'}`}
      style={active ? { background: color } : undefined}
    >
      {children}
    </button>
  )
}

export function LessonCard({ lesson }: { lesson: Lesson }) {
  const { t, lang } = useI18n()
  const { completed } = useProgress()
  const cat = getCategory(lesson.category)!
  const done = completed[lesson.id]
  return (
    <Link to={`/lesson/${lesson.id}`} className="group flex flex-col rounded-3xl bg-white p-6 ring-1 ring-navy-900/5 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-15px_rgba(13,18,51,.25)]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-bold" style={{ color: cat.color }}>
          <CategoryIcon cat={cat} size="sm" /> {cat.title[lang]}
        </span>
        {done && (
          <span className="flex items-center gap-1 rounded-full bg-lime/30 px-2.5 py-1 text-xs font-bold text-navy-900">
            <CheckCircle2 size={14} /> {done.score}/{done.total}
          </span>
        )}
      </div>
      <h3 className="font-display mt-4 flex-1 text-lg font-bold leading-snug">{lesson.title}</h3>
      <p className="mt-2 line-clamp-2 text-sm text-navy-900/60">{lesson.intro}</p>
      <div className="mt-5 flex items-center gap-3 text-xs font-semibold text-navy-900/50">
        <span className="flex items-center gap-1"><Clock size={14} /> {lesson.minutes} {t('min')}</span>
        {lesson.age !== 'all' && <span className="rounded-full bg-mist px-2 py-0.5">{lesson.age}</span>}
        <span className="ml-auto text-royal opacity-0 transition group-hover:opacity-100">{t('open')} →</span>
      </div>
    </Link>
  )
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <Mascot pose="thinking" className="mx-auto w-40" />
      <h1 className="font-display mt-6 text-2xl font-bold">404</h1>
      <Link to="/theory" className="mt-4 inline-block font-semibold text-royal">← Теория</Link>
    </div>
  )
}
