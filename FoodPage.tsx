import { useState } from 'react'
import { Copy, Minus, Plus, Trash2 } from 'lucide-react'
import AddFoodModal from '../components/AddFoodModal'
import { GOALS } from '../components/ProfileFields'
import { Bar } from '../components/ui'
import { dayTotals, targets } from '../lib/calc'
import { uid } from '../lib/dates'
import { useStore } from '../lib/store'
import type { FoodEntry, Meal } from '../types'

export default function FoodPage({ editTargets }: { editTargets: () => void }) {
  const { state, update, today } = useStore()
  const [date, setDate] = useState(today)
  const [adding, setAdding] = useState(false)
  const goal = targets(state.profile, state.overrides)
  const eaten = dayTotals(state.foodLog, date)
  const sugarColor = eaten.sugar > goal.sugar ? '#EF4444' : eaten.sugar >= goal.sugar * 0.8 ? '#F59E0B' : '#10B981'
  const entries = state.foodLog.filter((f) => f.date === date)

  const change = (id: string, fn: (e: FoodEntry) => FoodEntry[]) =>
    update((s) => ({ ...s, foodLog: s.foodLog.flatMap((e) => (e.id === id ? fn(e) : [e])) }))

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-2">
        <strong>{state.profile.name}</strong>
        <span className="chip">{GOALS[state.profile.goal]}</span>
        <button className="cursor-pointer text-sm text-emerald-700 underline" onClick={editTargets}>Edit targets in Profile</button>
        <input type="date" className="input !w-auto sm:ml-auto" value={date} max={today}
          onChange={(e) => setDate(e.target.value || today)} aria-label="Diary date" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="h2">Macronutrients</h2>
          <Bar label="Calories" value={eaten.kcal} max={goal.kcal} unit="kcal" />
          <Bar label="Protein" value={eaten.protein} max={goal.protein} unit="g" />
          <Bar label="Carbohydrates" value={eaten.carbs} max={goal.carbs} unit="g" />
          <Bar label="Fat" value={eaten.fat} max={goal.fat} unit="g" />
        </div>
        <div className="card space-y-3">
          <h2 className="h2">Malaysia Sugar Guard</h2>
          <Bar label="Sugar" value={eaten.sugar} max={goal.sugar} unit="g" color={sugarColor} />
          {eaten.sugar >= goal.sugar * 0.8 && (
            <p className="text-sm" style={{ color: sugarColor === '#EF4444' ? '#b91c1c' : '#92400e' }}>
              {eaten.sugar > goal.sugar ? 'Over your sugar cap. Choose “kosong” drinks for the rest of the day.' : 'Close to your sugar cap.'}
            </p>
          )}
          <Bar label="Sodium (limit)" value={eaten.sodium} max={goal.sodium} unit="mg" color={eaten.sodium > goal.sodium ? '#EF4444' : '#64748B'} />
          <Bar label="Dietary fiber" value={eaten.fiber} max={goal.fiber} unit="g" />
          <Bar label="Iron" value={eaten.iron} max={goal.iron} unit="mg" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Food diary</h2>
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add Food</button>
      </div>

      {(['Breakfast', 'Lunch', 'Dinner', 'Snacks'] as Meal[]).map((meal) => (
        <div key={meal} className="card">
          <h3 className="h2">{meal}</h3>
          {!entries.some((e) => e.meal === meal) && <p className="muted">Nothing logged.</p>}
          {entries.filter((e) => e.meal === meal).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2 first:border-0">
              <div>
                <p className="text-sm font-medium">{e.name}</p>
                <div className="flex flex-wrap gap-1">
                  <span className="chip">{Math.round(e.base.kcal * e.portion)} kcal</span>
                  <span className="chip">P {Math.round(e.base.protein * e.portion)}g</span>
                  <span className="chip">C {Math.round(e.base.carbs * e.portion)}g</span>
                  <span className="chip">F {Math.round(e.base.fat * e.portion)}g</span>
                  <span className={`chip ${e.base.sugar * e.portion > 15 ? '!bg-amber-100 !text-amber-800' : ''}`}>Sugar {Math.round(e.base.sugar * e.portion)}g</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button className="btn !p-1.5" aria-label={`Smaller portion of ${e.name}`} disabled={e.portion <= 0.25}
                  onClick={() => change(e.id, (x) => [{ ...x, portion: x.portion - 0.25 }])}><Minus size={14} /></button>
                <span className="w-12 text-center text-sm">{Math.round(e.portion * 100) / 100}x</span>
                <button className="btn !p-1.5" aria-label={`Larger portion of ${e.name}`}
                  onClick={() => change(e.id, (x) => [{ ...x, portion: x.portion + 0.25 }])}><Plus size={14} /></button>
                <button className="btn !p-1.5" aria-label={`Duplicate ${e.name}`}
                  onClick={() => change(e.id, (x) => [x, { ...x, id: uid() }])}><Copy size={14} /></button>
                <button className="btn !p-1.5" aria-label={`Delete ${e.name}`}
                  onClick={() => change(e.id, () => [])}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      ))}
      <p className="text-xs text-slate-400">Nutrition values are rough educational estimates.</p>
      {adding && <AddFoodModal date={date} onClose={() => setAdding(false)} />}
    </div>
  )
}
