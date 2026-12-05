import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { load, save } from './storage'

export type Lang = 'kk' | 'ru' | 'en'

const dict = {
  nav_dashboard: { kk: 'Басты бет', ru: 'Главная', en: 'Dashboard' },
  nav_theory: { kk: 'Теория', ru: 'Теория', en: 'Theory' },
  nav_ai: { kk: 'AI көмекші', ru: 'AI-помощник', en: 'AI Assistant' },
  nav_focus: { kk: 'Focus Room', ru: 'Focus Room', en: 'Focus Room' },
  nav_city: { kk: 'Менің қалам', ru: 'Мой город', en: 'My City' },
  guest: { kk: 'Қонақ режимі', ru: 'Гостевой режим', en: 'Guest mode' },

  hero_title: { kk: 'Құқығыңды біл. Өз шыңыңа жет.', ru: 'Знай свои права. Достигни своей вершины.', en: 'Know your rights. Reach your peak.' },
  hero_sub: {
    kk: 'Күнделікті өмірде өз құқықтарыңды түсін. Заңды қарапайым тілде үйреніп, саналы шешім қабылдауды баста.',
    ru: 'Понимай свои права в повседневной жизни. Изучай закон простым языком и принимай осознанные решения.',
    en: 'Understand your rights in everyday life. Learn the law in plain language and start making informed decisions.',
  },
  hero_cta: { kk: 'Оқуды бастау', ru: 'Начать обучение', en: 'Start learning' },
  hero_cta2: { kk: 'Платформа туралы', ru: 'О платформе', en: 'About the platform' },
  hero_badge: { kk: '14–25 жастағы жастарға', ru: 'Для молодёжи 14–25 лет', en: 'For young people aged 14–25' },
  stat_lessons: { kk: 'сабақ', ru: 'уроков', en: 'lessons' },
  stat_categories: { kk: 'бағыт', ru: 'направлений', en: 'categories' },
  stat_sources: { kk: 'ресми дереккөз', ru: 'офиц. источники', en: 'official sources' },

  why_title: { kk: 'Неге SHYŃ?', ru: 'Почему SHYŃ?', en: 'Why SHYŃ?' },
  why_sub: {
    kk: 'Заңды жаттау емес — түсіну, тану және әрекет ету.',
    ru: 'Не зубрить закон, а понимать, распознавать и действовать.',
    en: 'Not memorising the law — understanding, recognising and acting.',
  },
  why1_t: { kk: 'Түсін', ru: 'Понимай', en: 'Understand' },
  why1_d: { kk: 'Заңды қарапайым тілде түсін.', ru: 'Понимай закон простым языком.', en: 'Understand the law in plain language.' },
  why2_t: { kk: 'Таны', ru: 'Распознавай', en: 'Recognize' },
  why2_d: { kk: 'Өмірдегі құқықтық жағдайларды таны.', ru: 'Распознавай правовые ситуации в жизни.', en: 'Recognize legal situations in real life.' },
  why3_t: { kk: 'Әрекет ет', ru: 'Действуй', en: 'Act' },
  why3_d: { kk: 'Құқығыңды қорғаудың заңды жолдарын үйрен.', ru: 'Учись законным способам защиты прав.', en: 'Learn lawful ways to protect your rights.' },

  explore_title: { kk: 'Құқықтарыңды зертте', ru: 'Изучай свои права', en: 'Explore your rights' },
  explore_sub: { kk: '7 бағыт — өмірде ең жиі кездесетін тақырыптар.', ru: '7 направлений — самые частые жизненные темы.', en: '7 directions — the topics you meet most in life.' },
  lessons_count: { kk: 'сабақ', ru: 'урок(ов)', en: 'lessons' },
  open: { kk: 'Ашу', ru: 'Открыть', en: 'Open' },

  matters_title: { kk: 'Бұл неге маңызды?', ru: 'Почему это важно?', en: 'Why it matters' },
  matters_sub: { kk: 'Саған да болуы мүмкін жағдайлар. Біреуін таңда — сабақ ашылады.', ru: 'Ситуации, которые могут случиться с тобой. Выбери — откроется урок.', en: 'Situations that could happen to you. Pick one to open a lesson.' },

  continue_title: { kk: 'Оқуды жалғастыр', ru: 'Продолжи обучение', en: 'Continue learning' },
  progress: { kk: 'Жалпы прогресс', ru: 'Общий прогресс', en: 'Overall progress' },
  completed: { kk: 'Аяқталды', ru: 'Пройдено', en: 'Completed' },
  last_opened: { kk: 'Соңғы ашылған', ru: 'Последний открытый', en: 'Last opened' },
  next_lesson: { kk: 'Келесі ұсыныс', ru: 'Следующий урок', en: 'Recommended next' },
  nothing_yet: { kk: 'Әлі сабақ ашылған жоқ — біріншісінен баста!', ru: 'Ты ещё не открывал уроки — начни с первого!', en: 'No lessons opened yet — start with the first one!' },
  all_done: { kk: 'Барлық сабақ аяқталды!', ru: 'Все уроки пройдены!', en: 'All lessons completed!' },

  ai_title: { kk: 'Құқығыңа қатысты сұрағың бар ма?', ru: 'Есть вопрос о своих правах?', en: 'Have a question about your rights?' },
  ai_sub: { kk: 'Сұрағыңды жаз — көмекші тексерілген сабақтардан жауап пен ресми дереккөзді табады.', ru: 'Напиши вопрос — помощник найдёт ответ и официальный источник в проверенных уроках.', en: 'Ask — the assistant finds an answer and official source in verified lessons.' },
  ai_placeholder: { kk: 'Мысалы: интернет-дүкен ақшаны қайтармады…', ru: 'Например: интернет-магазин не вернул деньги…', en: 'e.g. an online shop refused my refund…' },
  ask: { kk: 'Сұрау', ru: 'Спросить', en: 'Ask' },

  focus_title: { kk: 'Өзіңе уақыт бөл. Біліміңді жетілдір.', ru: 'Удели время себе. Развивай знания.', en: 'Make time for yourself. Grow your knowledge.' },
  focus_cta: { kk: 'Сессияны бастау', ru: 'Начать сессию', en: 'Start learning session' },

  theory_title: { kk: 'Теория', ru: 'Теория', en: 'Theory' },
  theory_sub: { kk: 'Қазақстан заңнамасына негізделген қысқа сабақтар. Әр сабақта — ресми дереккөз.', ru: 'Короткие уроки по законодательству Казахстана. В каждом — официальный источник.', en: 'Short lessons based on Kazakhstan law. Each with an official source.' },
  search_ph: { kk: 'Сабақ немесе тақырып ізде…', ru: 'Поиск урока или темы…', en: 'Search lessons or topics…' },
  all: { kk: 'Барлығы', ru: 'Все', en: 'All' },
  no_results: { kk: 'Ештеңе табылмады.', ru: 'Ничего не найдено.', en: 'Nothing found.' },
  coming_soon: { kk: 'Жақында', ru: 'Скоро', en: 'Coming soon' },
  coming_note: { kk: 'Бұл тақырыптар ресми дереккөздермен тексерілген соң қосылады.', ru: 'Эти темы появятся после проверки по официальным источникам.', en: 'These topics will be added once verified against official sources.' },
  min: { kk: 'мин', ru: 'мин', en: 'min' },
  back: { kk: 'Артқа', ru: 'Назад', en: 'Back' },
  content_lang_note: { kk: '', ru: 'Учебные материалы пока на казахском языке.', en: 'Lesson content is currently in Kazakh.' },

  disclaimer: {
    kk: 'SHYŃ білім беру мақсатында жасалған. Бұл жеке заң кеңесі емес — нақты іс бойынша заңгерге жүгіну керек.',
    ru: 'SHYŃ создан в образовательных целях и не является юридической консультацией.',
    en: 'SHYŃ is educational and is not legal advice.',
  },
} as const

export type Key = keyof typeof dict

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }
const I18n = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => load<Lang>('lang', 'kk'))
  useEffect(() => {
    save('lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const t = (k: Key) => dict[k][lang] || dict[k].kk
  return <I18n.Provider value={{ lang, setLang, t }}>{children}</I18n.Provider>
}

export function useI18n() {
  const c = useContext(I18n)
  if (!c) throw new Error('useI18n outside provider')
  return c
}
