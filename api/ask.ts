/**
 * Vercel serverless function: POST /api/ask  { question: string }
 * Retrieval-augmented answer grounded ONLY in SHYŃ's verified lessons.
 * Requires ANTHROPIC_API_KEY in Vercel environment variables (server-side only).
 * If the key is missing, returns 503 and the client falls back to transparent search mode.
 */
import { searchLessons } from '../src/lib/search'
import { lessonToContext, SYSTEM_PROMPT } from '../src/lib/knowledge'

export async function POST(request: Request): Promise<Response> {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return json({ error: 'ai_not_configured' }, 503)

  let question = ''
  try {
    const body = (await request.json()) as { question?: unknown }
    question = typeof body.question === 'string' ? body.question.slice(0, 800).trim() : ''
  } catch {
    return json({ error: 'bad_request' }, 400)
  }
  if (!question) return json({ error: 'empty' }, 400)

  const hits = searchLessons(question, 3)
  if (hits.length === 0) {
    return json({ answer: null, lessonIds: [], grounded: false })
  }

  const context = hits.map((h) => lessonToContext(h.lesson)).join('\n\n')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: 700,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Тексерілген материал:\n\n${context}\n\n---\nПайдаланушы сұрағы:\n${question}`,
        },
      ],
    }),
  })

  if (!res.ok) return json({ error: 'upstream', status: res.status }, 502)
  const data = (await res.json()) as { content?: { type: string; text?: string }[] }
  const answer = (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim()

  return json({ answer, lessonIds: hits.map((h) => h.lesson.id), grounded: true })
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })
}
