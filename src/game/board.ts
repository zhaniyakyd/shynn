import type { T3 } from './buildings'

export type CellType = 'start' | 'land' | 'bonus' | 'challenge' | 'learning' | 'upgrade' | 'event'

export type Cell = { type: CellType; plotId?: string }

/** 20 cells around a 6×6 square, clockwise from the top-left corner. */
export const BOARD: Cell[] = [
  { type: 'start' },
  { type: 'land', plotId: 'p1' },
  { type: 'challenge' },
  { type: 'land', plotId: 'p2' },
  { type: 'bonus' },
  { type: 'event' },
  { type: 'land', plotId: 'p3' },
  { type: 'learning' },
  { type: 'land', plotId: 'p4' },
  { type: 'upgrade' },
  { type: 'challenge' },
  { type: 'land', plotId: 'p6' },
  { type: 'bonus' },
  { type: 'land', plotId: 'p7' },
  { type: 'learning' },
  { type: 'event' },
  { type: 'land', plotId: 'p10' },
  { type: 'challenge' },
  { type: 'upgrade' },
  { type: 'learning' },
]

export const CELL_STYLE: Record<CellType, { color: string; soft: string; label: T3 }> = {
  start: { color: '#0d1233', soft: '#c6f432', label: { kk: 'Старт', ru: 'Старт', en: 'Start' } },
  land: { color: '#b45309', soft: '#fef3c7', label: { kk: 'Жер', ru: 'Участок', en: 'Land' } },
  bonus: { color: '#ca8a04', soft: '#fef9c3', label: { kk: 'Бонус', ru: 'Бонус', en: 'Bonus' } },
  challenge: { color: '#e11d48', soft: '#ffe4e6', label: { kk: 'Құқықтық сынақ', ru: 'Правовой кейс', en: 'Legal challenge' } },
  learning: { color: '#16a34a', soft: '#dcfce7', label: { kk: 'Оқу орталығы', ru: 'Учебный центр', en: 'Learning center' } },
  upgrade: { color: '#6d3df5', soft: '#ede9fe', label: { kk: 'Жаңарту', ru: 'Улучшение', en: 'Upgrade' } },
  event: { color: '#0284c7', soft: '#e0f2fe', label: { kk: 'Оқиға', ru: 'Событие', en: 'Event' } },
}

/** Grid position (row, col) of each board index on a 6×6 square, clockwise. */
export function cellGridPos(i: number): { row: number; col: number } {
  if (i <= 5) return { row: 0, col: i }
  if (i <= 10) return { row: i - 5, col: 5 }
  if (i <= 15) return { row: 5, col: 15 - i }
  return { row: 20 - i, col: 0 }
}

export type GameEvent = { id: string; title: T3; text: T3; effect: { coins?: number; stability?: number; moves?: number; xp?: number }; challengeTopic?: string }

/** Random events are positive or neutral — the game never punishes with events. */
export const EVENTS: GameEvent[] = [
  {
    id: 'cleanup',
    title: { kk: 'Қалалық сенбілік', ru: 'Городской субботник', en: 'City clean-up day' },
    text: { kk: 'Тұрғындар бірге көшелерді тазалады.', ru: 'Жители вместе убрали улицы.', en: 'Citizens cleaned the streets together.' },
    effect: { stability: 3 },
  },
  {
    id: 'grant',
    title: { kk: 'Жастар гранты', ru: 'Молодёжный грант', en: 'Youth grant' },
    text: { kk: 'Қалаңыздың жобасы грант жеңіп алды.', ru: 'Проект вашего города выиграл грант.', en: 'Your city project won a grant.' },
    effect: { coins: 30 },
  },
  {
    id: 'openday',
    title: { kk: 'Ашық есік күні', ru: 'День открытых дверей', en: 'Open day' },
    text: { kk: 'Әкімдік тұрғындармен кездесті. Қосымша жүріс!', ru: 'Акимат встретился с жителями. Дополнительный ход!', en: 'The akimat met citizens. Extra roll!' },
    effect: { moves: 1 },
  },
  {
    id: 'volunteers',
    title: { kk: 'Волонтерлер апталығы', ru: 'Неделя волонтёров', en: 'Volunteer week' },
    text: { kk: 'Жастар волонтерлік жобаға қатысты.', ru: 'Молодёжь участвовала в волонтёрском проекте.', en: 'Young people joined a volunteer project.' },
    effect: { xp: 20, stability: 1 },
  },
  {
    id: 'fake-news',
    title: { kk: 'Фейк хабарлама тарады', ru: 'Распространился фейк', en: 'A fake message is spreading' },
    text: { kk: 'Тұрғындарға «тегін сыйлық» туралы күдікті хабар келді. Қалаға кеңес бер!', ru: 'Жителям пришло подозрительное сообщение о «бесплатном подарке». Помоги городу!', en: 'Citizens received a suspicious “free gift” message. Help your city!' },
    effect: {},
    challengeTopic: 'pdata',
  },
  {
    id: 'fair',
    title: { kk: 'Қалалық жәрмеңке', ru: 'Городская ярмарка', en: 'City fair' },
    text: { kk: 'Жәрмеңке қала қорына табыс әкелді.', ru: 'Ярмарка принесла доход в городской бюджет.', en: 'The fair brought income to the city fund.' },
    effect: { coins: 20 },
  },
]

export const getEvent = (id: string) => EVENTS.find((e) => e.id === id)
