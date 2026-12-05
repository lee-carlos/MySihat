import { useState } from 'react'
import { Bot, ChevronDown, Flame } from 'lucide-react'
import Body3D from '../components/Body3D'
import { Bar, Legend, Modal, Ring, StatusBadge } from '../components/ui'
import { MUSCLES } from '../data/muscles'
import {
  currentStreak, dayTotals, lastNDays, muscleInfo, nutritionDays, proteinRatio,
  readiness, recoveryDays, recoveryText, targets, workoutDays,
} from '../lib/calc'
import { fromKey } from '../lib/dates'
import { useStore } from '../lib/store'
import type { MuscleId } from '../types'

const ACTIONS = {
  ready: 'Good to include in your next session.',
  recovering: 'Light movement or stretching today; train it tomorrow.',
  rest: 'Give it rest and choose another muscle group.',
  untrained: 'Add one light exercise for this group when you are ready.',
}

const SERVICES = [
  ['Campus Wellbeing Clinic', 'For pain, injury, dizziness or any health worry.'],
  ['Campus Dietitian', 'For personal nutrition, sugar and meal planning advice.'],
  ['Campus Sports & Gym Facility', 'For technique coaching and a safe training plan.'],
]

function Breakdown({ onClose }: { onClose: () => void }) {
  const { state, today } = useStore()
  const r = readiness(state, today)
  const info = muscleInfo(state.sessions, proteinRatio(state, today), today)
  const goal = targets(state.profile, state.overrides)
  const eaten = dayTotals(state.foodLog, today)
  const pct = (v: number) => Math.round(v * 100)
  return (
    <Modal title="Readiness & Wellbeing Breakdown" onClose={onClose}>
      <p className="muted mb-3">
        {r.score}% = Recovery {pct(r.recovery)}% × 0.5 + Protein {pct(r.protein)}% × 0.3 + Sugar {pct(r.sugar)}% × 0.2
      </p>
      <h3 className="h2">A. Exercise and recovery</h3>
      <ul className="mb-4 mt-1 space-y-1">
        {Object.values(info).map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{MUSCLES[m.id].name} <span className="text-slate-400">· {recoveryText(m)}</span></span>
            <StatusBadge status={m.status} />
          </li>
        ))}
      </ul>
      <h3 className="h2">B. Food and Malaysia Sugar Guard</h3>
      <div className="mb-4 mt-2 space-y-2">
        <Bar label="Calories" value={eaten.kcal} max={goal.kcal} unit="kcal" />
        <Bar label="Protein" value={eaten.protein} max={goal.protein} unit="g" />
        <Bar label="Sugar" value={eaten.sugar} max={goal.sugar} unit="g" color={eaten.sugar > goal.sugar ? '#EF4444' : '#F59E0B'} />
      </div>
      <h3 className="h2">C. Community health services</h3>
      <div className="mt-2 space-y-2">
        {SERVICES.map(([name, text]) => (
          <div key={name} className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-semibold">{name}</p>
            <p className="muted">{text}</p>
          </div>
        ))}
        <p className="text-xs text-slate-400">
          Check your university's student services page for locations and hours. MySihat does not diagnose. In an emergency in Malaysia, call 999.
        </p>
      </div>
    </Modal>
  )
}

function Streaks() {
  const { state, today } = useStore()
  const [open, setOpen] = useState(false)
  const food = nutritionDays(state)
  const gym = workoutDays(state)
  const combined = currentStreak(new Set([...food, ...gym]), today)
  const week = lastNDays(today)
  return (
    <div className="card">
      <button className="flex w-full cursor-pointer items-center gap-2 text-sm font-semibold" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Flame size={18} className="text-amber-500" />
        {combined}-Day Streak · {week.filter((d) => gym.has(d)).length}/7 Active This Week
        <ChevronDown size={16} className={`ml-auto transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm">
          <p>Nutrition log streak: <strong>{currentStreak(food, today)} days</strong></p>
          <p>Workout / recovery streak: <strong>{currentStreak(recoveryDays(gym, today), today)} days</strong> <span className="text-slate-400">(one rest day is allowed)</span></p>
          <div className="grid grid-cols-7 gap-1 text-center">
            {week.map((d) => (
              <div key={d} className="rounded-lg bg-slate-50 p-1">
                <p className="text-xs text-slate-500">{fromKey(d).toLocaleDateString('en-GB', { weekday: 'short' })}</p>
                <p title="Food logged">{food.has(d) ? '🍽️' : '·'}</p>
                <p title="Workout done">{gym.has(d) ? '💪' : '·'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Activity() {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  return (
    <div className="card">
      <button className="flex w-full cursor-pointer items-center gap-2 text-sm font-semibold" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Bot size={18} className="shrink-0 text-emerald-600" />
        <span className="min-w-0 truncate text-left">Agent activity: {state.events[0]?.text ?? 'Nothing yet'}</span>
        <ChevronDown size={16} className={`ml-auto shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto text-sm">
          {state.events.map((e) => (
            <li key={e.id}>
              <span className="mr-2 text-slate-400">{new Date(e.time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
              {e.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Overview() {
  const { state, today } = useStore()
  const [selected, setSelected] = useState<MuscleId>()
  const [breakdown, setBreakdown] = useState(false)
  const ratio = proteinRatio(state, today)
  const info = muscleInfo(state.sessions, ratio, today)
  const r = readiness(state, today)
  const m = selected && info[selected]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="card">
          <Body3D info={info} selected={selected} onSelect={setSelected} />
          <div className="mt-3"><Legend /></div>
        </div>
        <div className="space-y-4">
          <button className="card flex w-full cursor-pointer flex-col items-center hover:border-emerald-400" onClick={() => setBreakdown(true)}>
            <Ring score={r.score} />
            <span className="mt-1 font-semibold">Daily Readiness & Balance</span>
            <span className="muted">Tap for the breakdown</span>
          </button>
          <div className="card" aria-live="polite">
            {m ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="h2">{MUSCLES[m.id].name}</h2>
                  <StatusBadge status={m.status} />
                </div>
                <p className="font-medium">{recoveryText(m)}</p>
                <p className="muted">
                  {m.lastDate
                    ? `Last trained ${fromKey(m.lastDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${Math.round(m.volume).toLocaleString()} kg volume`
                    : 'No sessions recorded.'}
                </p>
                <p className="muted">Recovery estimate adjusted for protein ({Math.round(ratio * 100)}% of target).</p>
                <p>{ACTIONS[m.status]}</p>
              </div>
            ) : <p className="muted">Select a muscle to see its recovery status.</p>}
          </div>
        </div>
      </div>
      <Streaks />
      <Activity />
      {breakdown && <Breakdown onClose={() => setBreakdown(false)} />}
    </div>
  )
}
