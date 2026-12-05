import type { AppState, FoodEntry, MuscleId, MuscleStatus, Nutrients, Profile, Session, SetRow, Targets } from '../types'
import { MUSCLE_IDS, MUSCLES } from '../data/muscles'
import { exerciseById, type Pattern } from '../data/exercises'
import { FOODS } from '../data/foods'
import { addDays, daysBetween } from './dates'

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export const bmi = (p: Profile) => p.weight / (p.height / 100) ** 2

/** Mifflin-St Jeor. The app does not ask for sex, so the midpoint constant (-78) is used. */
export const bmr = (p: Profile) => 10 * p.weight + 6.25 * p.height - 5 * p.age - 78

const ACTIVITY = { low: 1.375, moderate: 1.55, high: 1.725 }
const GOAL_KCAL = { muscle: 300, fatloss: -300, metabolic: 0, maintain: 0 }
const PROTEIN_PER_KG = { muscle: 1.8, fatloss: 1.8, metabolic: 1.4, maintain: 1.2 }

export function targets(p: Profile, overrides: Partial<Targets> = {}): Targets {
  // Safety: no calorie deficit when BMI is already below 18.5.
  const adjust = p.goal === 'fatloss' && bmi(p) < 18.5 ? 0 : GOAL_KCAL[p.goal]
  const kcal = overrides.kcal ?? Math.max(1500, Math.round((bmr(p) * ACTIVITY[p.activity] + adjust) / 10) * 10)
  const protein = overrides.protein ?? Math.round(p.weight * PROTEIN_PER_KG[p.goal])
  const fat = overrides.fat ?? Math.round((kcal * 0.25) / 9)
  const carbs = overrides.carbs ?? Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { kcal, protein, carbs, fat, sugar: overrides.sugar ?? p.sugarCap, sodium: 2000, fiber: 25, iron: 14 }
}

const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, sodium: 0, fiber: 0, iron: 0 }
export const NUTRIENT_KEYS = Object.keys(ZERO) as (keyof Nutrients)[]

export function sumNutrients(list: { base: Nutrients; portion: number }[]): Nutrients {
  const total = { ...ZERO }
  for (const { base, portion } of list) for (const k of NUTRIENT_KEYS) total[k] += base[k] * portion
  return total
}

export const dayTotals = (log: FoodEntry[], date: string) => sumNutrients(log.filter((f) => f.date === date))

/** Best of today and yesterday, so recovery does not look slower just because it is still morning. */
export function proteinRatio(s: AppState, today: string) {
  const goal = targets(s.profile, s.overrides).protein
  const best = Math.max(dayTotals(s.foodLog, today).protein, dayTotals(s.foodLog, addDays(today, -1)).protein)
  return clamp(best / goal)
}

export interface MuscleInfo {
  id: MuscleId
  status: MuscleStatus
  daysLeft: number
  progress: number // 0..1 of the recovery window
  lastDate?: string
  volume: number // kg x reps in the last session
}

const doneSets = (sets: SetRow[]) => sets.filter((x) => x.done)
export const volumeOf = (sets: SetRow[]) => doneSets(sets).reduce((a, x) => a + x.weight * x.reps, 0)

export function muscleInfo(sessions: Session[], ratio: number, today: string): Record<MuscleId, MuscleInfo> {
  const out = {} as Record<MuscleId, MuscleInfo>
  for (const id of MUSCLE_IDS) {
    let lastDate: string | undefined
    let volume = 0
    for (const s of sessions) {
      if (s.date > today) continue
      const hits = s.items.filter((i) => exerciseById(i.exerciseId).muscles.includes(id) && doneSets(i.sets).length)
      if (!hits.length || (lastDate && s.date < lastDate)) continue
      if (s.date !== lastDate) volume = 0
      lastDate = s.date
      volume += hits.reduce((a, i) => a + volumeOf(i.sets), 0)
    }
    if (!lastDate) {
      out[id] = { id, status: 'untrained', daysLeft: 0, progress: 1, volume: 0 }
      continue
    }
    // Low protein stretches the window by up to 25%.
    const needed = Math.round(MUSCLES[id].baseDays * (1.25 - 0.25 * ratio))
    const since = daysBetween(lastDate, today)
    const daysLeft = Math.max(0, needed - since)
    const status: MuscleStatus = daysLeft === 0 ? 'ready' : daysLeft === 1 ? 'recovering' : 'rest'
    out[id] = { id, status, daysLeft, progress: clamp(since / needed), lastDate, volume }
  }
  return out
}

export function recoveryText(m: MuscleInfo) {
  if (m.status === 'untrained') return 'No training logged yet'
  if (m.status === 'ready') return 'Ready to train'
  if (m.status === 'recovering') return 'Ready tomorrow'
  return `Needs ${m.daysLeft} more days of recovery`
}

export function readiness(s: AppState, today: string) {
  const muscles = Object.values(muscleInfo(s.sessions, proteinRatio(s, today), today))
  const trained = muscles.filter((m) => m.status !== 'untrained')
  const recovery = trained.length ? trained.reduce((a, m) => a + m.progress, 0) / trained.length : 1
  const goal = targets(s.profile, s.overrides)
  const eaten = dayTotals(s.foodLog, today)
  const protein = clamp(eaten.protein / goal.protein)
  const logged = s.foodLog.some((f) => f.date === today) // no data, no credit
  const sugar = !logged ? 0 : eaten.sugar <= goal.sugar ? 1 : clamp(1 - (eaten.sugar - goal.sugar) / goal.sugar)
  const score = Math.round((recovery * 0.5 + protein * 0.3 + sugar * 0.2) * 100)
  return { score, recovery, protein, sugar }
}

// ---------- Streaks ----------

export const nutritionDays = (s: AppState) => new Set(s.foodLog.map((f) => f.date))
export const workoutDays = (s: AppState) =>
  new Set(s.sessions.filter((x) => x.items.some((i) => doneSets(i.sets).length)).map((x) => x.date))

/** Consecutive days ending today. Today not logged yet does not break the run. */
export function currentStreak(days: Set<string>, today: string) {
  let d = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(d)) { n++; d = addDays(d, -1) }
  return n
}

/** Workout/recovery streak: one rest day between workouts still counts, two in a row ends it. */
export function recoveryDays(workouts: Set<string>, today: string) {
  const out = new Set(workouts)
  for (const d of workouts) {
    const next = addDays(d, 1)
    if (next <= today) out.add(next)
  }
  return out
}

export function longestStreak(days: Set<string>) {
  let best = 0
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue
    let n = 1
    while (days.has(addDays(d, n))) n++
    best = Math.max(best, n)
  }
  return best
}

export const lastNDays = (today: string, n = 7) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))

// ---------- Workout suggestions ----------

export function previousSets(sessions: Session[], exerciseId: string, before: string): SetRow[] {
  const past = sessions.filter((s) => s.date < before).sort((a, b) => b.date.localeCompare(a.date))
  for (const s of past) {
    const sets = s.items.filter((i) => i.exerciseId === exerciseId).flatMap((i) => doneSets(i.sets))
    if (sets.length) return sets
  }
  return []
}

export const isPeak = (sets: SetRow[]) => sets.length >= 3 && sets.every((x) => x.reps >= 15)

export type Suggestion =
  | { mode: 'deload'; uids: string[]; weight: number }
  | { mode: 'overload'; uids: string[] }
  | { mode: 'steady'; reason: string }

export function suggest(s: AppState, today: string): Suggestion {
  const session = s.sessions.find((x) => x.date === today)
  if (!session) return { mode: 'steady', reason: 'No session planned today.' }
  const withHistory = session.items.filter((i) => previousSets(s.sessions, i.exerciseId, today).length)
  if (!withHistory.length) return { mode: 'steady', reason: 'Complete this session once to unlock suggestions.' }

  // Judge recovery from before today's sets, so ticking a set does not change the advice.
  const before = s.sessions.filter((x) => x.date < today)
  const muscles = muscleInfo(before, proteinRatio(s, today), today)
  const allReady = session.items.every((i) =>
    exerciseById(i.exerciseId).muscles.every((m) => ['ready', 'untrained'].includes(muscles[m].status)))

  const peaks = withHistory.filter((i) => isPeak(previousSets(s.sessions, i.exerciseId, today)))
  if (peaks.length && (!allReady || readiness(s, today).score < 85)) {
    const weight = previousSets(s.sessions, peaks[0].exerciseId, today)[0].weight
    return { mode: 'deload', uids: peaks.map((i) => i.uid), weight }
  }
  if (allReady && proteinRatio(s, today) >= 0.8) return { mode: 'overload', uids: withHistory.map((i) => i.uid) }
  return {
    mode: 'steady',
    reason: allReady
      ? 'Repeat your last numbers. Reach 80% of your protein target to unlock progression.'
      : 'Some target muscles are still recovering. Keep the load comfortable or choose another group.',
  }
}

export function conflicts(session: Session) {
  const groups = new Map<Pattern, string[]>()
  for (const i of session.items) {
    const ex = exerciseById(i.exerciseId)
    groups.set(ex.pattern, [...(groups.get(ex.pattern) ?? []), ex.name])
  }
  return [...groups].filter(([, names]) => names.length > 1).map(([pattern, names]) => ({ pattern, names }))
}

// ---------- Meal recommendations (rule-based) ----------

export function recommendMeals(s: AppState, today: string) {
  const goal = targets(s.profile, s.overrides)
  const eaten = dayTotals(s.foodLog, today)
  const gap = Math.max(0, goal.protein - eaten.protein)
  const kcalLeft = goal.kcal - eaten.kcal
  const sugarLeft = goal.sugar - eaten.sugar
  const muscles = Object.values(muscleInfo(s.sessions, proteinRatio(s, today), today))
  const recovering = muscles.filter((m) => m.status === 'rest' || m.status === 'recovering').map((m) => MUSCLES[m.id].name)
  const { diet } = s.profile

  return FOODS
    .filter((f) => f.protein >= 8)
    .filter((f) => (diet !== 'vegetarian' || f.vegetarian) && (diet !== 'nodairy' || !f.dairy))
    .map((f) => ({
      food: f,
      score: Math.min(f.protein, gap || 20) * 3 - Math.max(0, f.sugar - sugarLeft) * 8
        - Math.max(0, f.kcal - kcalLeft) / 10 - f.sugar - f.sodium / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ food }) => {
      const parts = [gap > 0
        ? `Covers ${Math.round(Math.min(food.protein, gap))}g of your ${Math.round(gap)}g protein gap`
        : 'Your protein target is already met']
      if (recovering.length) parts.push(`supports recovery for ${recovering.slice(0, 2).join(' and ')}`)
      parts.push(food.sugar <= sugarLeft
        ? `keeps sugar under your ${goal.sugar}g cap`
        : `note: this goes over your ${goal.sugar}g sugar cap`)
      return { food, reason: parts.join(', ') + '.' }
    })
}
