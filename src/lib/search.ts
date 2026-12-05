import { lessons, type Lesson } from '../data/lessons'

/** Lower-case and strip punctuation. Kazakh letters are kept. */
export const norm = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim()

/** Very light stemming: compare word prefixes so «тауарым», «тауарды» match «тауар». */
const stemMatch = (word: string, token: string) => {
  if (word.length < 3 || token.length < 3) return word === token
  const n = Math.max(4, Math.min(word.length, token.length) - 2)
  return word.slice(0, n) === token.slice(0, n)
}

export type Hit = { lesson: Lesson; score: number }

export function searchLessons(query: string, limit = 3): Hit[] {
  const q = norm(query)
  if (!q) return []
  const qWords = q.split(' ').filter((w) => w.length > 1)

  const hits = lessons.map((lesson) => {
    let score = 0
    for (const kw of lesson.keywords) {
      const k = norm(kw)
      if (q.includes(k)) score += 6
      else if (k.split(' ').every((kp) => qWords.some((w) => stemMatch(w, kp)))) score += 4
    }
    const hay = norm([lesson.title, lesson.intro, lesson.situation, ...lesson.rights].join(' ')).split(' ')
    for (const w of qWords) {
      if (w.length < 3) continue
      if (hay.some((h) => stemMatch(h, w))) score += 1
    }
    return { lesson, score }
  })

  return hits.filter((h) => h.score >= 3).sort((a, b) => b.score - a.score).slice(0, limit)
}
