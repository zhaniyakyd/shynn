import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Bot, ExternalLink, Info, Loader2, Scale, Search, Send, Sparkles, UserRound } from 'lucide-react'
import Mascot from '../components/Mascot'
import { getCategory } from '../data/categories'
import { getLesson, type Lesson } from '../data/lessons'
import { useI18n } from '../lib/i18n'
import { searchLessons } from '../lib/search'

type Msg =
  | { role: 'user'; text: string }
  | { role: 'bot'; mode: 'ai' | 'search'; text: string | null; lessons: Lesson[] }

const examples = [
  'Интернет-дүкеннен сатып алған тауарым сипаттамаға сәйкес келмеді. Не істей аламын?',
  'Біреу менің фотомды рұқсатсыз Instagram-ға салды',
  '15 жастамын, жазда жұмыс істей аламын ба?',
  'Сыныптастарым WhatsApp-та мазақтайды',
]

async function askServer(question: string): Promise<{ answer: string | null; lessonIds: string[] } | null> {
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 20000)
    const res = await fetch('./api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question }),
      signal: ctrl.signal,
    })
    clearTimeout(timer)
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) return null
    const data = await res.json()
    if (typeof data !== 'object' || data === null || !('lessonIds' in data)) return null
    return data
  } catch {
    return null
  }
}

export default function Assistant() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [busy, setBusy] = useState(false)
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const askedInitial = useRef(false)

  const send = async (question: string) => {
    const q = question.trim()
    if (!q || busy) return
    setInput('')
    setMsgs((m) => [...m, { role: 'user', text: q }])
    setBusy(true)

    const server = await askServer(q)
    if (server) {
      setAiAvailable(true)
      const ls = server.lessonIds.map(getLesson).filter((x): x is Lesson => !!x)
      setMsgs((m) => [...m, { role: 'bot', mode: 'ai', text: server.answer, lessons: ls }])
    } else {
      setAiAvailable(false)
      const hits = searchLessons(q, 3).map((h) => h.lesson)
      setMsgs((m) => [...m, { role: 'bot', mode: 'search', text: null, lessons: hits }])
    }
    setBusy(false)
  }

  useEffect(() => {
    const q = params.get('q')
    if (q && !askedInitial.current) {
      askedInitial.current = true
      setParams({}, { replace: true })
      void send(q)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs, busy])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void send(input)
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col px-4 py-8 sm:px-6">
      <div className="flex items-center gap-4">
        <Mascot pose="thinking" className="w-20 shrink-0 sm:w-24" />
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">{t('nav_ai')}</h1>
          <p className="text-navy-900/60">{t('ai_sub')}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {aiAvailable === true && (
          <span className="flex items-center gap-1.5 rounded-full bg-royal/10 px-3 py-1.5 font-semibold text-royal"><Sparkles size={14} /> AI режимі: тек тексерілген сабақтарға сүйенеді</span>
        )}
        {aiAvailable === false && (
          <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 font-semibold text-amber-900"><Search size={14} /> Іздеу режимі: AI сервері қосылмаған, жауап — білім базасынан табылған сабақтар</span>
        )}
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-navy-900/60 ring-1 ring-navy-900/10"><Info size={14} /> Заң кеңесі емес</span>
      </div>

      <div className="mt-6 min-h-[320px] flex-1 space-y-5 rounded-3xl bg-white p-4 ring-1 ring-navy-900/5 sm:p-6">
        {msgs.length === 0 && (
          <div>
            <p className="text-sm font-semibold text-navy-900/50">Мысалы:</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {examples.map((e) => (
                <button key={e} onClick={() => void send(e)} className="rounded-2xl bg-mist p-4 text-left text-sm transition hover:bg-royal/10">
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end gap-3">
              <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-royal px-4 py-3 text-white">{m.text}</p>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900/5"><UserRound size={18} /></span>
            </div>
          ) : (
            <BotMessage key={i} m={m} />
          ),
        )}

        {busy && (
          <div className="flex items-center gap-3 text-navy-900/60">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime"><Bot size={18} /></span>
            <Loader2 className="animate-spin" size={18} /> Тексерілген материалдан іздеп жатырмын…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="sticky bottom-4 mt-4 flex gap-2 rounded-3xl bg-white p-2 shadow-[0_10px_40px_-10px_rgba(13,18,51,.25)] ring-1 ring-navy-900/10">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('ai_placeholder')}
          className="min-w-0 flex-1 rounded-2xl px-4 py-3 focus:outline-none"
          aria-label={t('ai_title')}
        />
        <button disabled={busy || !input.trim()} className="flex items-center gap-2 rounded-2xl bg-lime px-5 font-bold text-navy-950 transition hover:bg-[#d4ff4a] disabled:opacity-40" type="submit">
          <Send size={18} /> <span className="hidden sm:inline">{t('ask')}</span>
        </button>
      </form>
    </div>
  )
}

function BotMessage({ m }: { m: Extract<Msg, { role: 'bot' }> }) {
  const { lang } = useI18n()
  const empty = m.lessons.length === 0
  return (
    <div className="flex gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime"><Bot size={18} /></span>
      <div className="min-w-0 flex-1 space-y-3">
        {m.mode === 'ai' && m.text && (
          <div className="whitespace-pre-line rounded-2xl rounded-tl-md bg-mist px-4 py-3 leading-relaxed">{m.text}</div>
        )}
        {empty ? (
          <div className="rounded-2xl rounded-tl-md bg-mist px-4 py-3 leading-relaxed">
            Бұл сұрақ бойынша SHYŃ-да тексерілген сабақ әзірге жоқ. Жорамал жауап бергім келмейді.{' '}
            <Link to="/theory" className="font-semibold text-royal">Теория бөлімін</Link> қарап шық немесе заңгерге жүгін. Ресми заң мәтіндері:{' '}
            <a className="font-semibold text-royal" href="https://adilet.zan.kz/kaz" target="_blank" rel="noreferrer">adilet.zan.kz</a>.
          </div>
        ) : (
          <>
            {m.mode === 'search' && (
              <p className="rounded-2xl rounded-tl-md bg-mist px-4 py-3">
                Сұрағыңа ең жақын тексерілген {m.lessons.length > 1 ? 'сабақтар' : 'сабақ'}:
              </p>
            )}
            {m.lessons.map((l) => {
              const cat = getCategory(l.category)!
              return (
                <div key={l.id} className="overflow-hidden rounded-2xl ring-1 ring-navy-900/10">
                  <div className="p-4">
                    <span className="text-xs font-bold" style={{ color: cat.color }}>{cat.title[lang]}</span>
                    <p className="font-display mt-1 font-bold">{l.title}</p>
                    {m.mode === 'search' && <p className="mt-2 text-sm text-navy-900/70">{l.intro}</p>}
                  </div>
                  <div className="space-y-2 border-t border-navy-900/5 bg-royal/[0.03] p-4">
                    {l.law.map((r) => (
                      <a key={r.article + r.law} href={r.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 text-sm hover:text-royal">
                        <Scale size={15} className="mt-0.5 shrink-0 text-royal" />
                        <span><b>{r.article}</b> — {r.law.replace(/ \(.*\)$/, '')}{!r.verifiedAt && <em className="ml-1 text-amber-700">(тексеруді қажет етеді)</em>}</span>
                        <ExternalLink size={13} className="mt-1 shrink-0 opacity-50" />
                      </a>
                    ))}
                  </div>
                  <Link to={`/lesson/${l.id}`} className="flex items-center justify-between bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-royal">
                    Сабақты ашу <ArrowRight size={16} />
                  </Link>
                </div>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}
