import { useState } from 'react'
import { HeartPulse } from 'lucide-react'
import { CARLOS, demoState } from '../data/seed'
import { addEvent, useStore } from '../lib/store'
import { targets } from '../lib/calc'
import { todayKey } from '../lib/dates'
import type { Profile } from '../types'
import { BiometricFields, GoalFields, NutritionFields, validProfile } from '../components/ProfileFields'

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const { state, update } = useStore()
  const rerun = state.foodLog.length > 0 || state.sessions.length > 1
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Profile>(
    rerun ? state.profile : { ...CARLOS, name: '', age: 0, height: 0, weight: 0 },
  )
  const set = (patch: Partial<Profile>) => setDraft({ ...draft, ...patch })
  const preview = targets(draft)

  const finish = () => {
    update((s) => addEvent({
      ...s,
      onboarded: true,
      profile: draft,
      overrides: {},
      weights: [...s.weights.filter((w) => rerun && w.date !== todayKey()), { date: todayKey(), kg: draft.weight }],
    }, `Profile calibrated for ${draft.name}.`))
    onDone()
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <HeartPulse className="text-emerald-600" />
          <h1 className="text-xl font-bold">MySihat</h1>
          {step > 0 && <span className="chip ml-auto">{step < 4 ? `Step ${step} of 3` : 'Preview'}</span>}
        </div>

        {step === 0 && <>
          <p>MySihat is an educational wellbeing companion. It does <strong>not</strong> diagnose illness or injury, and all numbers are estimates.</p>
          <p className="muted">Setup takes about a minute. Your data stays in this browser.</p>
        </>}
        {step === 1 && <><h2 className="h2">About you</h2><BiometricFields value={draft} onChange={set} /></>}
        {step === 2 && <><h2 className="h2">Goal and activity</h2><GoalFields value={draft} onChange={set} /></>}
        {step === 3 && <><h2 className="h2">Nutrition and Sugar Guard</h2><NutritionFields value={draft} onChange={set} /></>}
        {step === 4 && <>
          <h2 className="h2">Your estimated daily targets</h2>
          <div className="grid grid-cols-2 gap-2">
            {[['Calories', preview.kcal, 'kcal'], ['Protein', preview.protein, 'g'], ['Carbs', preview.carbs, 'g'],
              ['Fat', preview.fat, 'g'], ['Free sugar cap', preview.sugar, 'g']].map(([label, v, unit]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-lg font-bold">{v} <span className="text-sm font-normal">{unit}</span></p>
              </div>
            ))}
          </div>
          <p className="muted">Educational estimates. A campus dietitian can give personal advice.</p>
        </>}

        <div className="flex justify-between gap-2">
          <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          {step < 4
            ? <button className="btn btn-primary" disabled={step === 1 && !validProfile(draft)} onClick={() => setStep(step + 1)}>
                {step === 0 ? 'I understand, continue' : 'Next'}
              </button>
            : <button className="btn btn-primary" onClick={finish}>Start MySihat Journey</button>}
        </div>
        <button className="w-full cursor-pointer text-sm text-slate-500 underline"
          onClick={() => {
            if (rerun && !window.confirm('Replace your data with the Carlos demo?')) return
            update(demoState)
            onDone()
          }}>
          Skip and load Carlos demo
        </button>
      </div>
    </div>
  )
}
