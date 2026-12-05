import type { MuscleId, MuscleStatus } from '../types'

export const MUSCLES: Record<MuscleId, { name: string; baseDays: number }> = {
  pectorals: { name: 'Pectorals', baseDays: 3 },
  deltoids: { name: 'Deltoids', baseDays: 2 },
  biceps: { name: 'Biceps', baseDays: 2 },
  triceps: { name: 'Triceps', baseDays: 2 },
  forearms: { name: 'Forearms', baseDays: 2 },
  lats: { name: 'Lats & Rhomboids', baseDays: 3 },
  abs: { name: 'Abs', baseDays: 2 },
  quadriceps: { name: 'Quadriceps', baseDays: 3 },
  hamstrings: { name: 'Hamstrings', baseDays: 3 },
  glutes: { name: 'Glutes', baseDays: 3 },
  calves: { name: 'Calves', baseDays: 2 },
}

export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[]

export const STATUS: Record<MuscleStatus, { label: string; color: string }> = {
  ready: { label: 'Ready', color: '#10B981' },
  recovering: { label: 'Recovering', color: '#F59E0B' },
  rest: { label: 'Recovery Needed', color: '#EF4444' },
  untrained: { label: 'Untrained', color: '#94A3B8' },
}
