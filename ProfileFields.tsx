import type { Activity, Diet, Goal, Profile } from '../types'
import { bmi } from '../lib/calc'

export const GOALS: Record<Goal, string> = {
  muscle: 'Muscle Gain', fatloss: 'Fat Loss', metabolic: 'Sugar & Metabolic Control', maintain: 'Maintain Wellbeing',
}
const ACTIVITIES: Record<Activity, string> = { low: '1–2 days a week', moderate: '3–4 days a week', high: '5 or more days a week' }
const DIETS: Record<Diet, string> = { none: 'No restriction', vegetarian: 'Vegetarian', nodairy: 'No dairy' }

export const LIMITS = { age: [18, 80], height: [120, 230], weight: [35, 250] } as const

export const validProfile = (p: Profile) =>
  p.name.trim().length > 0 &&
  (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).every((k) => p[k] >= LIMITS[k][0] && p[k] <= LIMITS[k][1])

type Props = { value: Profile; onChange: (patch: Partial<Profile>) => void }

export function BiometricFields({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <label className="col-span-3">
        <span className="label">Name</span>
        <input className="input" value={value.name} maxLength={40} onChange={(e) => onChange({ name: e.target.value })} />
      </label>
      {([['age', 'Age'], ['height', 'Height (cm)'], ['weight', 'Weight (kg)']] as const).map(([key, label]) => (
        <label key={key}>
          <span className="label">{label}</span>
          <input className="input" type="number" inputMode="decimal" value={value[key] || ''}
            min={LIMITS[key][0]} max={LIMITS[key][1]} onChange={(e) => onChange({ [key]: Number(e.target.value) })} />
        </label>
      ))}
      <p className="col-span-3 text-xs text-slate-400">Adults only: age 18–80, height 120–230 cm, weight 35–250 kg.</p>
    </div>
  )
}

function Select<T extends string>({ label, value, options, onChange }:
  { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v as string}</option>)}
      </select>
    </label>
  )
}

export function GoalFields({ value, onChange }: Props) {
  return (
    <div className="space-y-2">
      <Select label="Primary goal" value={value.goal} options={GOALS} onChange={(goal) => onChange({ goal })} />
      <Select label="Weekly activity" value={value.activity} options={ACTIVITIES} onChange={(activity) => onChange({ activity })} />
      {value.goal === 'fatloss' && value.height > 0 && bmi(value) < 18.5 && (
        <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
          Your BMI estimate is under 18.5, so no calorie deficit is applied. Please talk to a campus clinic or dietitian first.
        </p>
      )}
    </div>
  )
}

export function NutritionFields({ value, onChange }: Props) {
  return (
    <div className="space-y-2">
      <Select label="Daily free-sugar cap" value={String(value.sugarCap) as '50' | '35'}
        options={{ '50': '50g (WHO standard)', '35': '35g (strict preventive)' }}
        onChange={(v) => onChange({ sugarCap: Number(v) })} />
      <Select label="Dietary preference" value={value.diet} options={DIETS} onChange={(diet) => onChange({ diet })} />
    </div>
  )
}
