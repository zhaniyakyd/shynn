import { useState, type ReactNode } from 'react'
import { CheckCircle2, ChevronRight, Gavel } from 'lucide-react'
import { CHALLENGES, TOPIC_LABEL, type ChallengeTopic } from '../../game/challenges'
import { REWARDS } from '../../game/config'
import { useCity } from '../../lib/city'
import { useI18n } from '../../lib/i18n'
import { ChallengeCard } from './parts'

export default function Challenges() {
  const { state, tr } = useCity(false)
  const { lang } = useI18n()
  const [topic, setTopic] = useState<ChallengeTopic | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  if (!state) return null
  const list = CHALLENGES.filter((c) => topic === 'all' || c.topic === topic)
  const solved = CHALLENGES.filter((c) => state.ch[c.id]?.solved).length
  const current = open ?? list.find((c) => !state.ch[c.id]?.solved)?.id ?? list[0]?.id

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="space-y-4">
        <div className="rounded-3xl bg-navy-900 p-5 text-white">
          <p className="flex items-center gap-2 text-sm font-semibold text-lime"><Gavel size={16} /> {tr('tab_challenges')}</p>
          <p className="font-display mt-1 text-3xl font-bold">{solved} <span className="text-lg text-white/50">/ {CHALLENGES.length}</span></p>
          <p className="mt-2 text-sm text-white/70">{tr('challenges_intro')}</p>
          <p className="mt-2 text-xs text-white/50">+{REWARDS.challenge.coins} {tr('coins').toLowerCase()} · +{REWARDS.challenge.xp} XP · +{REWARDS.challenge.stability}% {tr('stability').toLowerCase()}</p>
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={topic === 'all'} onClick={() => setTopic('all')} color="#0d1233">{tr('choose_challenge')}</Chip>
          {(Object.keys(TOPIC_LABEL) as ChallengeTopic[]).map((t) => (
            <Chip key={t} active={topic === t} onClick={() => { setTopic(t); setOpen(null) }} color={TOPIC_LABEL[t].color}>{TOPIC_LABEL[t][lang]}</Chip>
          ))}
        </div>
        <ul className="space-y-2" data-testid="challenge-list">
          {list.map((c) => {
            const done = state.ch[c.id]?.solved
            const active = c.id === current
            return (
              <li key={c.id}>
                <button
                  onClick={() => {
                    setOpen(c.id)
                    if (window.matchMedia('(max-width: 1023px)').matches) setTimeout(() => document.getElementById('challenge-detail')?.scrollIntoView({ behavior: 'smooth' }), 50)
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition ${active ? 'bg-white ring-2 ring-royal' : 'bg-white ring-1 ring-navy-900/5 hover:ring-navy-900/20'}`}
                  data-challenge={c.id}
                >
                  <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: TOPIC_LABEL[c.topic].color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold" style={{ color: TOPIC_LABEL[c.topic].color }}>{TOPIC_LABEL[c.topic][lang]}</span>
                    <span className="block truncate font-semibold">{c.title}</span>
                  </span>
                  {done ? <CheckCircle2 size={20} className="shrink-0 text-lime-dark" aria-label={tr('solved')} /> : <span className="shrink-0 rounded-full bg-royal/10 px-2 py-0.5 text-[11px] font-bold text-royal">{tr('new')}</span>}
                  <ChevronRight size={18} className="shrink-0 text-navy-900/30" />
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <section id="challenge-detail" className="scroll-mt-20 rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 sm:p-7 lg:sticky lg:top-20 lg:self-start">
        {current && <ChallengeCard key={current} id={current} />}
      </section>
    </div>
  )
}

function Chip({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${active ? 'text-white' : 'bg-white text-navy-900/70 ring-1 ring-navy-900/10 hover:ring-navy-900/30'}`}
      style={active ? { background: color } : undefined}
    >
      {children}
    </button>
  )
}
