import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { lessons } from '../data/lessons'
import { load, save } from './storage'

type State = {
  completed: Record<string, { score: number; total: number; at: string }>
  lastOpened: string | null
}

type Ctx = State & {
  markOpened: (id: string) => void
  markCompleted: (id: string, score: number, total: number) => void
  reset: () => void
  percent: number
  nextLesson: string | null
}

const P = createContext<Ctx | null>(null)
const EMPTY: State = { completed: {}, lastOpened: null }

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => load('progress', EMPTY))
  useEffect(() => {
    save('progress', state)
  }, [state])

  const markOpened = (id: string) => setState((s) => (s.lastOpened === id ? s : { ...s, lastOpened: id }))
  const markCompleted = (id: string, score: number, total: number) =>
    setState((s) => ({ ...s, completed: { ...s.completed, [id]: { score, total, at: new Date().toISOString() } } }))
  const reset = () => setState(EMPTY)

  const done = lessons.filter((l) => state.completed[l.id]).length
  const percent = Math.round((done / lessons.length) * 100)
  const nextLesson = lessons.find((l) => !state.completed[l.id] && l.id !== state.lastOpened)?.id
    ?? lessons.find((l) => !state.completed[l.id])?.id
    ?? null

  return (
    <P.Provider value={{ ...state, markOpened, markCompleted, reset, percent, nextLesson }}>{children}</P.Provider>
  )
}

export function useProgress() {
  const c = useContext(P)
  if (!c) throw new Error('useProgress outside provider')
  return c
}
