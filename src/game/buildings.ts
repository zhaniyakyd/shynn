export type T3 = { kk: string; ru: string; en: string }

export type BuildingType =
  | 'residential'
  | 'school'
  | 'university'
  | 'hospital'
  | 'library'
  | 'park'
  | 'youth'
  | 'legal'
  | 'government'

export type Zone = 'residential' | 'social' | 'civic' | 'green'

/** What must be true before a level can be built. Lesson ids are checked against SERVER-graded quizzes. */
export type Requirement = { lessons?: string[]; anyLessons?: number; challenges?: number }

export type BuildingEffect = { stability: number; xpBonus: number; coinBonus: number }

export type BuildingDef = {
  type: BuildingType
  group: 'education' | 'health' | 'culture' | 'civic' | 'living'
  color: string
  roof: string
  /** Name at each of the 4 levels */
  levels: [T3, T3, T3, T3]
  /** Cost to build level 1, then to upgrade to level 2, 3, 4 */
  costs: [number, number, number, number]
  /** Requirement per level (index 0 = to build level 1) */
  req: [Requirement, Requirement, Requirement, Requirement]
  /** Effect per level (cumulative value at that level) */
  perLevel: BuildingEffect
  zones: Zone[]
  desc: T3
}

const t = (kk: string, ru: string, en: string): T3 => ({ kk, ru, en })
const NONE: Requirement = {}

export const MAX_LEVEL = 4

export const BUILDINGS: BuildingDef[] = [
  {
    type: 'residential',
    group: 'living',
    color: '#f59e0b',
    roof: '#b45309',
    levels: [t('Тұрғын үй', 'Жилой дом', 'Housing'), t('Тұрғын кварталы', 'Жилой квартал', 'Housing block'), t('Шағын аудан', 'Микрорайон', 'Neighbourhood'), t('Заманауи аудан', 'Современный район', 'Modern district')],
    costs: [80, 200, 450, 900],
    req: [NONE, NONE, { anyLessons: 2 }, { anyLessons: 4 }],
    perLevel: { stability: 1, xpBonus: 0, coinBonus: 0 },
    zones: ['residential'],
    desc: t('Қала тұрғындарына үй. Даму деңгейін көтереді.', 'Дома для горожан. Повышает уровень развития.', 'Homes for citizens. Raises development.'),
  },
  {
    type: 'school',
    group: 'education',
    color: '#22c55e',
    roof: '#c2410c',
    levels: [t('Бастауыш мектеп', 'Начальная школа', 'Primary school'), t('Мектеп', 'Школа', 'School'), t('Лицей', 'Лицей', 'Lyceum'), t('Мамандандырылған мектеп', 'Специализированная школа', 'Specialised school')],
    costs: [100, 350, 800, 1600],
    req: [NONE, NONE, { lessons: ['right-to-education'] }, { anyLessons: 6 }],
    perLevel: { stability: 0, xpBonus: 5, coinBonus: 0 },
    zones: ['social'],
    desc: t('Тәжірибе (XP) жинауды жылдамдатады.', 'Ускоряет получение XP.', 'Boosts XP you earn.'),
  },
  {
    type: 'university',
    group: 'education',
    color: '#6d3df5',
    roof: '#3b2a8f',
    levels: [t('Колледж', 'Колледж', 'College'), t('Институт', 'Институт', 'Institute'), t('Университет', 'Университет', 'University'), t('Ұлттық университет', 'Национальный университет', 'National university')],
    costs: [200, 500, 1100, 2200],
    req: [{ lessons: ['right-to-education'] }, { anyLessons: 4 }, { anyLessons: 7 }, { anyLessons: 10 }],
    perLevel: { stability: 0, xpBonus: 8, coinBonus: 0 },
    zones: ['social'],
    desc: t('Ең күшті XP бонусы. Ашу үшін «Білім алу құқығы» сабағын тапсыр.', 'Самый сильный бонус XP. Открывается уроком «Право на образование».', 'Strongest XP bonus. Unlocked by the “Right to education” lesson.'),
  },
  {
    type: 'hospital',
    group: 'health',
    color: '#38bdf8',
    roof: '#e2e8f0',
    levels: [t('Медпункт', 'Медпункт', 'Clinic'), t('Аурухана', 'Больница', 'Hospital'), t('Қалалық аурухана', 'Городская больница', 'City hospital'), t('Медициналық орталық', 'Медицинский центр', 'Medical centre')],
    costs: [120, 400, 900, 1800],
    req: [NONE, NONE, { anyLessons: 4 }, { challenges: 6 }],
    perLevel: { stability: 3, xpBonus: 0, coinBonus: 0 },
    zones: ['social'],
    desc: t('Қала тұрақтылығын арттырады.', 'Повышает стабильность города.', 'Raises city stability.'),
  },
  {
    type: 'library',
    group: 'culture',
    color: '#a855f7',
    roof: '#581c87',
    levels: [t('Кітапхана', 'Библиотека', 'Library'), t('Оқу залы', 'Читальный зал', 'Reading hall'), t('Медиатека', 'Медиатека', 'Media library'), t('Ұлттық кітапхана', 'Национальная библиотека', 'National library')],
    costs: [150, 500, 1100, 2200],
    req: [NONE, { lessons: ['freedom-of-speech'] }, { anyLessons: 5 }, { anyLessons: 8 }],
    perLevel: { stability: 0, xpBonus: 0, coinBonus: 5 },
    zones: ['social', 'green'],
    desc: t('Оқудан түсетін монетаны көбейтеді.', 'Увеличивает монеты за обучение.', 'More coins from learning.'),
  },
  {
    type: 'park',
    group: 'culture',
    color: '#4ade80',
    roof: '#15803d',
    levels: [t('Сквер', 'Сквер', 'Square'), t('Саябақ', 'Парк', 'Park'), t('Орталық саябақ', 'Центральный парк', 'Central park'), t('Ботаникалық бақ', 'Ботанический сад', 'Botanical garden')],
    costs: [60, 180, 400, 800],
    req: [NONE, NONE, { challenges: 2 }, { challenges: 5 }],
    perLevel: { stability: 2, xpBonus: 0, coinBonus: 0 },
    zones: ['green', 'residential'],
    desc: t('Тұрғындардың көңіл-күйі мен тұрақтылық.', 'Настроение жителей и стабильность.', 'Citizen wellbeing and stability.'),
  },
  {
    type: 'youth',
    group: 'culture',
    color: '#f472b6',
    roof: '#9d174d',
    levels: [t('Жастар клубы', 'Молодёжный клуб', 'Youth club'), t('Жастар орталығы', 'Молодёжный центр', 'Youth centre'), t('Жастар хабы', 'Молодёжный хаб', 'Youth hub'), t('Жастар сарайы', 'Дворец молодёжи', 'Youth palace')],
    costs: [150, 450, 1000, 2000],
    req: [{ lessons: ['bullying'] }, NONE, { lessons: ['work-age'] }, { challenges: 6 }],
    perLevel: { stability: 1, xpBonus: 0, coinBonus: 3 },
    zones: ['residential', 'civic'],
    desc: t('Ашу үшін «Буллинг» сабағын тапсыр.', 'Открывается уроком о буллинге.', 'Unlocked by the bullying lesson.'),
  },
  {
    type: 'legal',
    group: 'civic',
    color: '#0ea5e9',
    roof: '#0c4a6e',
    levels: [t('Заң кеңесі пункті', 'Пункт юрконсультаций', 'Legal advice desk'), t('Заң көмегі орталығы', 'Центр правовой помощи', 'Legal aid centre'), t('Заң клиникасы', 'Юридическая клиника', 'Legal clinic'), t('Құқықтық сауаттылық орталығы', 'Центр правовой грамотности', 'Legal literacy centre')],
    costs: [200, 500, 1100, 2200],
    req: [{ lessons: ['legal-help'] }, { lessons: ['equality-court'] }, { challenges: 5 }, { anyLessons: 10 }],
    perLevel: { stability: 4, xpBonus: 0, coinBonus: 5 },
    zones: ['civic'],
    desc: t('Ашу үшін «Құқықтық көмек» сабағын тапсыр.', 'Открывается уроком «Правовая помощь».', 'Unlocked by the “Legal help” lesson.'),
  },
  {
    type: 'government',
    group: 'civic',
    color: '#64748b',
    roof: '#1e293b',
    levels: [t('ХҚКО', 'ЦОН', 'Public service centre'), t('Аудан әкімдігі', 'Районный акимат', 'District akimat'), t('Қала әкімдігі', 'Городской акимат', 'City akimat'), t('Мемлекеттік қызмет орталығы', 'Госцентр', 'Government centre')],
    costs: [250, 600, 1300, 2600],
    req: [{ lessons: ['appeal-state-bodies'] }, { anyLessons: 5 }, { lessons: ['administrative-responsibility'] }, { challenges: 10 }],
    perLevel: { stability: 3, xpBonus: 2, coinBonus: 2 },
    zones: ['civic'],
    desc: t('Ашу үшін «Мемлекеттік органдарға өтініш» сабағын тапсыр.', 'Открывается уроком «Обращения в госорганы».', 'Unlocked by the “Appeals to state bodies” lesson.'),
  },
]

export const getBuilding = (type: string) => BUILDINGS.find((b) => b.type === type)

export type PlotDef = { id: string; name: T3; zone: Zone; price: number; row: number; col: number }

/** 12 territories on a 4×3 isometric grid. */
export const PLOTS: PlotDef[] = [
  { id: 'p1', name: t('Бәйтерек кварталы', 'Квартал Байтерек', 'Baiterek block'), zone: 'residential', price: 100, row: 0, col: 0 },
  { id: 'p2', name: t('Білім алаңы', 'Площадь знаний', 'Knowledge square'), zone: 'social', price: 120, row: 0, col: 1 },
  { id: 'p3', name: t('Ақ жол', 'Ак жол', 'Ak Zhol'), zone: 'green', price: 80, row: 0, col: 2 },
  { id: 'p4', name: t('Әділет көшесі', 'Улица Адилет', 'Adilet street'), zone: 'civic', price: 150, row: 0, col: 3 },
  { id: 'p5', name: t('Жастар ауданы', 'Молодёжный район', 'Youth quarter'), zone: 'residential', price: 110, row: 1, col: 0 },
  { id: 'p6', name: t('Орталық алаң', 'Центральная площадь', 'Central square'), zone: 'civic', price: 200, row: 1, col: 1 },
  { id: 'p7', name: t('Денсаулық бағы', 'Сад здоровья', 'Health garden'), zone: 'social', price: 140, row: 1, col: 2 },
  { id: 'p8', name: t('Өзен жағалауы', 'Набережная', 'Riverside'), zone: 'green', price: 90, row: 1, col: 3 },
  { id: 'p9', name: t('Самал', 'Самал', 'Samal'), zone: 'residential', price: 120, row: 2, col: 0 },
  { id: 'p10', name: t('Ғылым қалашығы', 'Научный городок', 'Science campus'), zone: 'social', price: 180, row: 2, col: 1 },
  { id: 'p11', name: t('Тәуелсіздік даңғылы', 'Проспект Независимости', 'Independence avenue'), zone: 'civic', price: 220, row: 2, col: 2 },
  { id: 'p12', name: t('Көктем саябағы', 'Парк Коктем', 'Koktem park'), zone: 'green', price: 100, row: 2, col: 3 },
]

export const getPlot = (id: string) => PLOTS.find((p) => p.id === id)

export const ZONE_LABEL: Record<Zone, T3> = {
  residential: t('Тұрғын аймақ', 'Жилая зона', 'Residential'),
  social: t('Әлеуметтік аймақ', 'Социальная зона', 'Social'),
  civic: t('Азаматтық аймақ', 'Гражданская зона', 'Civic'),
  green: t('Жасыл аймақ', 'Зелёная зона', 'Green'),
}

export const ZONE_COLOR: Record<Zone, string> = {
  residential: '#fde68a',
  social: '#bbf7d0',
  civic: '#bae6fd',
  green: '#86efac',
}

export const buildingsForZone = (zone: Zone) => BUILDINGS.filter((b) => b.zones.includes(zone))
