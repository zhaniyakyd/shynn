import { Info } from 'lucide-react'
import Logo from './Logo'
import { useI18n } from '../lib/i18n'

export default function Footer() {
  const { t } = useI18n()
  return (
    <footer className="mt-20 bg-navy-950 text-white/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-md text-sm leading-relaxed">{t('hero_title')}</p>
          <p className="mt-6 flex max-w-md gap-2 text-xs leading-relaxed text-white/50">
            <Info size={16} className="shrink-0" /> {t('disclaimer')}
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-white">Ресми дереккөздер</p>
          <ul className="space-y-2">
            <li><a className="hover:text-lime" href="https://adilet.zan.kz/kaz" target="_blank" rel="noreferrer">Әділет — adilet.zan.kz</a></li>
            <li><a className="hover:text-lime" href="https://zan.gov.kz/" target="_blank" rel="noreferrer">Эталондық бақылау банкі — zan.gov.kz</a></li>
            <li><a className="hover:text-lime" href="https://www.gov.kz/" target="_blank" rel="noreferrer">Мемлекеттік органдар — gov.kz</a></li>
            <li><a className="hover:text-lime" href="https://egov.kz/" target="_blank" rel="noreferrer">Электрондық үкімет — egov.kz</a></li>
          </ul>
          <p className="mt-8 text-xs text-white/40">© 2026 SHYŃ · INNOFEST QYZYLORDA</p>
        </div>
      </div>
    </footer>
  )
}
