import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BookOpen, Bot, Building2, LayoutGrid, Menu, Timer, UserRound, X } from 'lucide-react'
import Logo from './Logo'
import { useI18n, type Lang } from '../lib/i18n'

const langs: { id: Lang; label: string }[] = [
  { id: 'kk', label: 'ҚАЗ' },
  { id: 'ru', label: 'РУС' },
  { id: 'en', label: 'ENG' },
]

export default function Navbar() {
  const { t, lang, setLang } = useI18n()
  const { pathname } = useLocation()
  // menu is tied to the page it was opened on, so it closes itself on navigation
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setOpenOn((typeof v === 'function' ? v(open) : v) ? pathname : null)
  const dark = pathname === '/'

  const links = [
    { to: '/', label: t('nav_dashboard'), icon: LayoutGrid, end: true },
    { to: '/theory', label: t('nav_theory'), icon: BookOpen, end: false },
    { to: '/assistant', label: t('nav_ai'), icon: Bot, end: false },
    { to: '/focus', label: t('nav_focus'), icon: Timer, end: false },
    { to: '/city', label: t('nav_city'), icon: Building2, end: false },
  ]

  const base = dark ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-navy-900/70 hover:text-navy-900 hover:bg-navy-900/5'
  const active = dark ? 'text-white bg-white/12' : 'text-royal bg-royal/10'

  return (
    <header className={`sticky top-0 z-40 backdrop-blur-xl ${dark ? 'bg-navy-950/70 border-b border-white/10' : 'bg-white/80 border-b border-navy-900/8'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" onClick={() => setOpen(false)} aria-label="SHYŃ">
          <Logo light={dark} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `rounded-xl px-3.5 py-2 text-sm font-semibold transition ${isActive ? active : base}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className={`flex rounded-xl p-1 text-xs font-bold ${dark ? 'bg-white/10' : 'bg-navy-900/5'}`} role="group" aria-label="Тіл / Язык / Language">
            {langs.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                aria-pressed={lang === l.id}
                className={`rounded-lg px-2 py-1.5 transition ${lang === l.id ? 'bg-lime text-navy-900' : dark ? 'text-white/70 hover:text-white' : 'text-navy-900/60 hover:text-navy-900'}`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <span className={`hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold lg:flex ${dark ? 'text-white/80' : 'text-navy-900/70'}`} title={t('guest')}>
            <UserRound size={18} /> {t('guest')}
          </span>
          <button
            className={`rounded-xl p-2 md:hidden ${dark ? 'text-white' : 'text-navy-900'}`}
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className={`border-t px-4 pb-4 pt-2 md:hidden ${dark ? 'border-white/10 bg-navy-950' : 'border-navy-900/10 bg-white'}`}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold ${isActive ? active : base}`}
            >
              <l.icon size={20} /> {l.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
