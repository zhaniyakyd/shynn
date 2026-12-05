export type CategoryId =
  | 'fundamental'
  | 'digital'
  | 'education'
  | 'consumer'
  | 'labor'
  | 'responsibility'
  | 'everyday'

export type Category = {
  id: CategoryId
  num: string
  icon: 'scale' | 'shield' | 'graduation' | 'cart' | 'briefcase' | 'gavel' | 'home'
  color: string // accent hex
  soft: string // light background hex
  title: { kk: string; ru: string; en: string }
  desc: { kk: string; ru: string; en: string }
  /** Topics from the curriculum that are planned but not written yet. */
  upcoming: string[]
}

export const categories: Category[] = [
  {
    id: 'fundamental',
    num: '01',
    icon: 'scale',
    color: '#6d3df5',
    soft: '#efe9ff',
    title: { kk: 'Негізгі құқықтар', ru: 'Основные права', en: 'Fundamental Rights' },
    desc: {
      kk: 'Конституция кепілдік беретін құқықтар мен бостандықтар.',
      ru: 'Права и свободы, гарантированные Конституцией.',
      en: 'Rights and freedoms guaranteed by the Constitution.',
    },
    upcoming: ['Жеке өмірге қол сұғылмаушылық', 'Құқықтарды қорғау жолдары', 'Адамның негізгі құқықтары мен бостандықтары'],
  },
  {
    id: 'digital',
    num: '02',
    icon: 'shield',
    color: '#0ea5e9',
    soft: '#e3f5fd',
    title: { kk: 'Цифрлық құқықтар', ru: 'Цифровые права', en: 'Digital Rights & Safety' },
    desc: {
      kk: 'Дербес деректер, суретің және интернеттегі қауіпсіздік.',
      ru: 'Персональные данные, твоё фото и безопасность в сети.',
      en: 'Personal data, your photos and online safety.',
    },
    upcoming: ['Интернеттегі алаяқтық', 'Авторлық құқық', 'Цифрлық ортадағы жауапкершілік'],
  },
  {
    id: 'education',
    num: '03',
    icon: 'graduation',
    color: '#16a34a',
    soft: '#e6f8ec',
    title: { kk: 'Білім және жастар', ru: 'Образование и молодёжь', en: 'Education & Youth Rights' },
    desc: {
      kk: 'Оқушы мен студенттің құқықтары, буллингтен қорғану.',
      ru: 'Права школьников и студентов, защита от буллинга.',
      en: 'Student rights and protection from bullying.',
    },
    upcoming: ['Білім алушының міндеттері', 'Білім беру ортасындағы кемсітушілік'],
  },
  {
    id: 'consumer',
    num: '04',
    icon: 'cart',
    color: '#ff7a59',
    soft: '#fff0eb',
    title: { kk: 'Тұтынушы құқықтары', ru: 'Права потребителей', en: 'Consumer Rights' },
    desc: {
      kk: 'Тауарды қайтару, айырбастау және сатушының міндеттері.',
      ru: 'Возврат и обмен товара, обязанности продавца.',
      en: 'Returns, exchanges and what sellers must do.',
    },
    upcoming: ['Интернет-дүкеннен сатып алу', 'Қызмет көрсету кезіндегі даулар'],
  },
  {
    id: 'labor',
    num: '05',
    icon: 'briefcase',
    color: '#d97706',
    soft: '#fdf3e2',
    title: { kk: 'Еңбек құқықтары', ru: 'Трудовые права', en: 'Labor Rights' },
    desc: {
      kk: 'Алғашқы жұмыс, еңбек шарты және жұмыс уақыты.',
      ru: 'Первая работа, трудовой договор и рабочее время.',
      en: 'First job, employment contract and working hours.',
    },
    upcoming: ['Еңбекке ақы төлеу', 'Демалыс құқығы'],
  },
  {
    id: 'responsibility',
    num: '06',
    icon: 'gavel',
    color: '#e11d48',
    soft: '#fde8ed',
    title: { kk: 'Заң және жауапкершілік', ru: 'Закон и ответственность', en: 'Law & Responsibility' },
    desc: {
      kk: 'Құқық бұзушылық және жасқа байланысты жауаптылық.',
      ru: 'Правонарушения и ответственность по возрасту.',
      en: 'Offences and age-based responsibility.',
    },
    upcoming: ['Қоғамдық ортадағы құқықтар мен міндеттер'],
  },
  {
    id: 'everyday',
    num: '07',
    icon: 'home',
    color: '#7c3aed',
    soft: '#f1eafe',
    title: { kk: 'Күнделікті құқық', ru: 'Право в жизни', en: 'Everyday Law' },
    desc: {
      kk: 'Мемлекеттік органдарға жүгіну және заң көмегі.',
      ru: 'Обращения в госорганы и юридическая помощь.',
      en: 'Contacting state bodies and getting legal help.',
    },
    upcoming: ['Тұрғын үйді жалға алу', 'Келісімшарттар', 'Қарыз және міндеттемелер'],
  },
]

export const getCategory = (id: string) => categories.find((c) => c.id === id)
