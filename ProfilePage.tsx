import { useState } from 'react'
import { RotateCcw, UserCog } from 'lucide-react'
import { BiometricFields, GoalFields, NutritionFields, validProfile } from '../components/ProfileFields'
import { demoState } from '../data/seed'
import { bmi, bmr, currentStreak, lastNDays, longestStreak, nutritionDays, targets, workoutDays } from '../lib/calc'
import { fromKey } from '../lib/dates'
import { addEvent, useStore } from '../lib/store'
import type { Profile, Targets } from '../types'

const FIELDS: [keyof Targets, string][] = [
  ['kcal', 'Calories (kcal)'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)'], ['sugar', 'Sugar cap (g)'],
]

export default function ProfilePage({ rerun }: { rerun: () => void }) {
  const { state, update, today } = useStore()
  const [draft, setDraft] = useState<Profile>(state.profile)
  const [saved, setSaved] = useState(false)
  const valid = validProfile(draft)
  const preview = targets(valid ? draft : state.profile, state.overrides)
  const shown = valid ? draft : state.profile
  const set = (patch: Partial<Profile>) => { setDraft({ ...draft, ...patch }); setSaved(false) }

  const save = () => {
    update((s) => addEvent({
      ...s,
      profile: draft,
      weights: draft.weight === s.profile.weight ? s.weights
        : [...s.weights.filter((w) => w.date !== today), { date: today, kg: draft.weight }],
    }, 'Profile updated. Targets, readiness and workout advice recalculated.'))
    setSaved(true)
  }

  const override = (key: keyof Targets, value: string) =>
    update((s) => {
      const overrides = { ...s.overrides }
      if (Number(value) > 0) overrides[key] = Number(value)
      else delete overrides[key]
      return { ...s, overrides }
    })

  const food = nutritionDays(state)
  const gym = workoutDays(state)
  const all = new Set([...food, ...gym])
  const week = lastNDays(today)

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h2 className="h2">Personal biometrics</h2>
        <BiometricFields value={draft} onChange={set} />
        <p className="muted">
          BMI {bmi(shown).toFixed(1)} · BMR about {Math.round(bmr(shown))} kcal/day. Educational estimates; BMI does not account for muscle.
        </p>
        <h2 className="h2">Goal and nutrition</h2>
        <GoalFields value={draft} onChange={set} />
        <NutritionFields value={draft} onChange={set} />
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" disabled={!valid} onClick={save}>Save changes</button>
          {saved && <span className="text-sm text-emerald-700">Saved</span>}
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="h2">Daily targets</h2>
        <p className="muted">Calculated automatically. Type a number to override, or clear it to go back to automatic.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {FIELDS.map(([key, label]) => (
            <label key={key}>
              <span className="label">{label}</span>
              <input className="input" type="number" min={0} placeholder={String(preview[key])}
                value={state.overrides[key] ?? ''} onChange={(e) => override(key, e.target.value)} />
            </label>
          ))}
        </div>
        <button className="btn" disabled={!Object.keys(state.overrides).length} onClick={() => update((s) => ({ ...s, overrides: {} }))}>
          Reset to automatic
        </button>
      </div>

      <div className="card space-y-2 text-sm">
        <h2 className="h2">Streak and consistency</h2>
        <p>Current streak: <strong>{currentStreak(all, today)} days</strong> · Longest: <strong>{longestStreak(all)} days</strong></p>
        <p>This week: nutrition logged <strong>{week.filter((d) => food.has(d)).length}/7</strong> days, workouts <strong>{week.filter((d) => gym.has(d)).length}/7</strong> days</p>
        <h3 className="font-semibold">Weight check-ins</h3>
        <ul>
          {[...state.weights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((w) => (
            <li key={w.date} className="flex justify-between border-t border-slate-100 py-1">
              <span>{fromKey(w.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span>{w.kg} kg</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card space-y-2">
        <h2 className="h2">System and demo controls</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={rerun}><UserCog size={16} /> Re-run First-Login Onboarding</button>
          <button className="btn" onClick={() => {
            if (!window.confirm('Replace all data in this browser with the Carlos demo?')) return
            const fresh = demoState()
            update(() => fresh)
            setDraft(fresh.profile)
          }}><RotateCcw size={16} /> Reset Demo Data (Carlos Preset)</button>
        </div>
      </div>
    </div>
  )
}
