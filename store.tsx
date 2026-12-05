import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppState, Food, Meal, Session } from '../types'
import { emptyState, plannedSession } from '../data/seed'
import { todayKey, uid } from './dates'

const KEY = 'mysihat-state-v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return withToday(JSON.parse(raw))
  } catch { /* storage blocked or corrupted: start fresh */ }
  return emptyState()
}

/** Each new day gets its own planned session. */
function withToday(s: AppState): AppState {
  const today = todayKey()
  if (s.sessions.some((x) => x.date === today)) return s
  return { ...s, sessions: [...s.sessions, plannedSession(today, s.sessions)] }
}

export function addEvent(s: AppState, text: string): AppState {
  return { ...s, events: [{ id: uid(), time: new Date().toISOString(), text }, ...s.events].slice(0, 20) }
}

export function addFoods(s: AppState, items: { food: Food; portion: number }[], meal: Meal, date: string, via: string) {
  const entries = items.map(({ food, portion }) => ({ id: uid(), date, meal, name: food.name, portion, base: food }))
  const protein = Math.round(items.reduce((a, i) => a + i.food.protein * i.portion, 0))
  return addEvent(
    { ...s, foodLog: [...s.foodLog, ...entries] },
    `${via}: added ${items.map((i) => i.food.name).join(', ')} (+${protein}g protein). Recovery and readiness updated.`,
  )
}

export const updateToday = (s: AppState, change: (x: Session) => Session): AppState => ({
  ...s,
  sessions: s.sessions.map((x) => (x.date === todayKey() ? change(x) : x)),
})

type Update = (change: (s: AppState) => AppState) => void
const Ctx = createContext<{ state: AppState; update: Update; today: string } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const [today, setToday] = useState(todayKey)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* keep running in memory */ }
  }, [state])

  useEffect(() => {
    const t = setInterval(() => {
      if (todayKey() !== today) { setToday(todayKey()); setState(withToday) }
    }, 60_000)
    return () => clearInterval(t)
  }, [today])

  const update: Update = (change) => setState((s) => withToday(change(s)))
  return <Ctx.Provider value={{ state, update, today }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)!
