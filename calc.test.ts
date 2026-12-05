import { describe, expect, it } from 'vitest'
import { demoState, emptyState, CARLOS } from '../data/seed'
import { conflicts, currentStreak, muscleInfo, proteinRatio, readiness, recommendMeals, suggest, targets, workoutDays, lastNDays, nutritionDays } from './calc'
import { parseSpeech } from './voice'
import { todayKey, uid } from './dates'

const today = todayKey()

describe('targets', () => {
  it('gives no calorie deficit to an underweight profile', () => {
    const thin = { ...CARLOS, weight: 48 }
    expect(targets({ ...thin, goal: 'fatloss' }).kcal).toBe(targets({ ...thin, goal: 'maintain' }).kcal)
  })
  it('respects manual overrides', () => {
    expect(targets(CARLOS, { protein: 120 }).protein).toBe(120)
  })
})

describe('demo data', () => {
  const s = demoState()
  const m = muscleInfo(s.sessions, proteinRatio(s, today), today)

  it('shows all four recovery colours', () => {
    expect(m.lats.status).toBe('ready')
    expect(m.biceps.status).toBe('ready')
    expect(m.pectorals.status).toBe('recovering')
    expect(m.quadriceps.status).toBe('rest')
    expect(m.abs.status).toBe('untrained')
  })
  it('has readiness near 78%', () => {
    expect(readiness(s, today).score).toBeGreaterThanOrEqual(75)
    expect(readiness(s, today).score).toBeLessThanOrEqual(81)
  })
  it('has a 7-day streak with 5 workout days', () => {
    expect(currentStreak(nutritionDays(s), today)).toBe(7)
    expect(lastNDays(today).filter((d) => workoutDays(s).has(d)).length).toBe(5)
  })
  it('recommends a deload after a 3x15 peak', () => {
    const tip = suggest(s, today)
    expect(tip.mode).toBe('deload')
    if (tip.mode === 'deload') expect(tip.weight).toBe(40)
  })
  it('warns when two vertical pulls are in one session', () => {
    const session = s.sessions.find((x) => x.date === today)!
    expect(conflicts(session)).toHaveLength(0)
    const more = { ...session, items: [...session.items, { uid: uid(), exerciseId: 'pull-up', sets: [], note: '' }] }
    expect(conflicts(more)[0].pattern).toBe('vertical-pull')
  })
  it('recommends only vegetarian meals to vegetarians', () => {
    const v = { ...s, profile: { ...s.profile, diet: 'vegetarian' as const } }
    expect(recommendMeals(v, today).every((r) => r.food.vegetarian)).toBe(true)
  })
})

describe('new user', () => {
  it('gets no sugar or protein credit before logging food', () => {
    expect(readiness(emptyState(), today).score).toBe(50)
  })
  it('has no invented weights in the first plan', () => {
    expect(emptyState().sessions[0].items.every((i) => i.sets.every((x) => x.weight === 0))).toBe(true)
  })
  it('starts with every muscle untrained', () => {
    const m = muscleInfo(emptyState().sessions, 0, today)
    expect(Object.values(m).every((x) => x.status === 'untrained')).toBe(true)
  })
})

describe('voice parser', () => {
  const ids = (t: string) => parseSpeech(t).map((r) => [r.food.id, r.portion])
  it('reads English', () => {
    expect(ids('I had two boiled eggs and a glass of teh tarik')).toEqual([['egg', 2], ['teh-tarik', 1]])
  })
  it('reads Bahasa Melayu', () => {
    expect(ids('Saya makan nasi lemak dengan teh o kosong')).toEqual([['nasi-lemak', 1], ['teh-o', 1]])
  })
  it('reads Bahasa Indonesia', () => {
    expect(ids('Aku makan dua butir telur dan setengah porsi mie goreng')).toEqual([['egg', 2], ['mee-goreng', 0.5]])
  })
  it('returns nothing for unknown text', () => {
    expect(ids('hello there')).toEqual([])
  })
})
