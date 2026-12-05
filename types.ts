export type Goal = 'muscle' | 'fatloss' | 'metabolic' | 'maintain'
export type Activity = 'low' | 'moderate' | 'high'
export type Diet = 'none' | 'vegetarian' | 'nodairy'
export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'

export interface Profile {
  name: string
  age: number
  height: number // cm
  weight: number // kg
  goal: Goal
  activity: Activity
  sugarCap: number // g per day
  diet: Diet
}

export interface Nutrients {
  kcal: number
  protein: number
  carbs: number
  fat: number
  sugar: number
  sodium: number // mg
  fiber: number
  iron: number // mg
}

export type Targets = Nutrients

export interface Food extends Nutrients {
  id: string
  name: string
  serving: string
  vegetarian: boolean
  dairy: boolean
  aliases: string[] // words the voice parser recognises (EN / BM / ID)
}

export interface FoodEntry {
  id: string
  date: string // YYYY-MM-DD
  meal: Meal
  name: string
  portion: number // 1 = one serving
  base: Nutrients // values for one serving
}

export type MuscleId =
  | 'pectorals' | 'deltoids' | 'biceps' | 'triceps' | 'forearms' | 'lats'
  | 'abs' | 'quadriceps' | 'hamstrings' | 'glutes' | 'calves'

export type MuscleStatus = 'ready' | 'recovering' | 'rest' | 'untrained'

export interface SetRow {
  weight: number
  reps: number
  done: boolean
}

export interface SessionItem {
  uid: string
  exerciseId: string
  sets: SetRow[]
  note: string
}

export interface Session {
  date: string
  title: string
  items: SessionItem[]
}

export interface AppState {
  onboarded: boolean
  profile: Profile
  overrides: Partial<Targets>
  foodLog: FoodEntry[]
  sessions: Session[]
  weights: { date: string; kg: number }[]
  events: { id: string; time: string; text: string }[]
}
