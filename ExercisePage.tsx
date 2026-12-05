import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeftRight, Check, Play, Plus, Timer, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import Body3D from '../components/Body3D'
import MovementPlayer from '../components/MovementPlayer'
import { Legend, Modal, StatusBadge } from '../components/ui'
import { EXERCISES, exerciseById, PATTERNS, type Exercise } from '../data/exercises'
import { MUSCLES } from '../data/muscles'
import { conflicts, muscleInfo, previousSets, proteinRatio, recoveryText, suggest, volumeOf } from '../lib/calc'
import { uid } from '../lib/dates'
import { addEvent, updateToday, useStore } from '../lib/store'
import type { MuscleId, SessionItem, SetRow } from '../types'

const REST_SECONDS = 90

/** Pick an exercise, either to add one or to replace `swapping`. */
function Picker({ swapping, onClose }: { swapping?: SessionItem; onClose: () => void }) {
  const { state, update, today } = useStore()
  const session = state.sessions.find((s) => s.date === today)!
  const current = swapping && exerciseById(swapping.exerciseId)
  const others = session.items.filter((i) => i.uid !== swapping?.uid).map((i) => exerciseById(i.exerciseId))
  const options = EXERCISES.filter((x) =>
    x.id !== current?.id && (!current || x.muscles.some((m) => current.muscles.includes(m))))

  const pick = (ex: Exercise) => {
    const prev = previousSets(state.sessions, ex.id, today)
    const sets: SetRow[] = prev.length
      ? prev.map((p) => ({ ...p, done: false }))
      : Array.from({ length: 3 }, () => ({ weight: 0, reps: 10, done: false }))
    const item = { uid: uid(), exerciseId: ex.id, sets, note: '' }
    update((s) => addEvent(
      updateToday(s, (x) => ({
        ...x,
        items: swapping ? x.items.map((i) => (i.uid === swapping.uid ? item : i)) : [...x.items, item],
      })),
      swapping ? `Swapped ${current!.name} for ${ex.name}.` : `Added ${ex.name} to today's session.`,
    ))
    onClose()
  }

  return (
    <Modal title={current ? `Swap ${current.name}` : 'Add Exercise'} onClose={onClose}>
      <div className="space-y-2">
        {options.map((ex) => {
          const clash = others.find((o) => o.pattern === ex.pattern)
          return (
            <div key={ex.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div>
                <p className="text-sm font-semibold">{ex.name}</p>
                <p className="text-xs text-slate-500">{ex.muscles.map((m) => MUSCLES[m].name).join(', ')} · {PATTERNS[ex.pattern].label}</p>
                {clash && <p className="text-xs text-amber-700">⚠ Overlaps with {clash.name}: same movement pattern.</p>}
              </div>
              <button className={`btn shrink-0 ${clash ? '' : 'btn-primary'}`} onClick={() => pick(ex)}>
                {clash ? 'Use anyway' : 'Select'}
              </button>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

function SuggestionBanner() {
  const { state, update, today } = useStore()
  const tip = suggest(state, today)
  const session = state.sessions.find((s) => s.date === today)!

  if (tip.mode === 'steady') return <div className="card muted">{tip.reason}</div>

  const items = session.items.filter((i) => tip.uids.includes(i.uid))
  const names = items.map((i) => exerciseById(i.exerciseId).name).join(', ')
  const applied = tip.mode === 'deload'
    ? items.every((i) => i.sets.length === 2 && i.sets.every((s) => s.reps === 12))
    : items.every((i) => i.sets.every((s) => s.weight > (previousSets(state.sessions, i.exerciseId, today)[0]?.weight ?? 0)))

  const apply = () => update((s) => addEvent(
    updateToday(s, (x) => ({
      ...x,
      items: x.items.map((i) => {
        if (!tip.uids.includes(i.uid)) return i
        if (tip.mode === 'overload') return { ...i, sets: i.sets.map((set) => (set.done ? set : { ...set, weight: set.weight + 2.5 })) }
        // Deload: two sets of 12. Completed sets are never thrown away.
        const keep = Math.max(2, i.sets.filter((set) => set.done).length)
        return { ...i, sets: i.sets.slice(0, keep).map((set) => (set.done ? set : { ...set, reps: 12 })) }
      }),
    })),
    tip.mode === 'deload' ? `Applied deload (2×12) to ${names}.` : `Applied +2.5kg progression to ${names}.`,
  ))

  return (
    <div className="card !border-emerald-200 !bg-emerald-50">
      <p className="flex items-center gap-2 font-semibold">
        {tip.mode === 'deload' ? <><TrendingDown size={18} /> Deload suggestion</> : <><TrendingUp size={18} /> Progression suggestion</>}
      </p>
      <p className="my-2 text-sm">
        {tip.mode === 'deload'
          ? <>You hit <strong>3 × 15 reps</strong> last time on {names}. To manage fatigue, consider <strong>2 × 12 reps @ {tip.weight}kg</strong> today.</>
          : <>Your target muscles are ready and protein is on track. Try <strong>+2.5kg</strong> (or 1–2 more reps) on {names}.</>}
      </p>
      <button className="btn btn-primary" disabled={applied} onClick={apply}>
        {applied ? 'Applied' : tip.mode === 'deload' ? 'Apply 2×12 Suggestion' : 'Apply +2.5kg'}
      </button>
      <p className="mt-2 text-xs text-slate-500">Educational estimate only. Stop if something hurts and ask a coach or clinic.</p>
    </div>
  )
}

function ExerciseCard({ item, onRest, onSwap, onPlay }:
  { item: SessionItem; onRest: () => void; onSwap: () => void; onPlay: () => void }) {
  const { state, update, today } = useStore()
  const ex = exerciseById(item.exerciseId)
  const prev = previousSets(state.sessions, ex.id, today)

  const edit = (change: (i: SessionItem) => SessionItem) =>
    update((s) => updateToday(s, (x) => ({ ...x, items: x.items.map((i) => (i.uid === item.uid ? change(i) : i)) })))
  const editSet = (n: number, patch: Partial<SetRow>) =>
    edit((i) => ({ ...i, sets: i.sets.map((s, k) => (k === n ? { ...s, ...patch } : s)) }))

  const tick = (n: number) => {
    const done = !item.sets[n].done
    editSet(n, { done })
    if (!done) return
    onRest()
    update((s) => addEvent(s, `${ex.name} set ${n + 1} done. ${ex.muscles.map((m) => MUSCLES[m].name).join(', ')} now recovering.`))
  }

  return (
    <div className="card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="h2">{ex.name}</h3>
          <p className="text-xs text-slate-500">{ex.muscles.map((m) => MUSCLES[m].name).join(', ')} · {PATTERNS[ex.pattern].label}</p>
        </div>
        <div className="flex gap-1">
          <button className="btn !py-1" onClick={onPlay}><Play size={14} /> Guide</button>
          <button className="btn !py-1" onClick={onSwap}><ArrowLeftRight size={14} /> Swap</button>
          <button className="btn !p-1.5" aria-label={`Remove ${ex.name}`}
            onClick={() => update((s) => updateToday(s, (x) => ({ ...x, items: x.items.filter((i) => i.uid !== item.uid) })))}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        {item.sets.map((set, n) => {
          const p = prev[n]
          return (
            <div key={n} className={`flex flex-wrap items-center gap-2 rounded-lg p-1.5 ${set.done ? 'bg-emerald-50' : ''}`}>
              <span className="w-10 text-sm font-medium">Set {n + 1}</span>
              <input className="input !w-16 !px-2" type="number" min={0} step={0.5} aria-label={`Set ${n + 1} weight in kg`}
                value={set.weight} onChange={(e) => editSet(n, { weight: Math.max(0, Number(e.target.value)) })} />
              <span className="text-xs text-slate-500">kg ×</span>
              <input className="input !w-16 !px-2" type="number" min={0} aria-label={`Set ${n + 1} reps`}
                value={set.reps} onChange={(e) => editSet(n, { reps: Math.max(0, Math.round(Number(e.target.value))) })} />
              <span className="text-xs text-slate-400">{p ? `Prev: ${p.weight}kg × ${p.reps}` : 'No history'}</span>
              <button className={`btn ml-auto !p-1.5 ${set.done ? 'btn-primary' : ''}`} aria-pressed={set.done}
                aria-label={`Mark set ${n + 1} complete`} onClick={() => tick(n)}><Check size={16} /></button>
            </div>
          )
        })}
      </div>

      <div className="mt-2 flex gap-2">
        <button className="btn !py-1 !text-xs" onClick={() => edit((i) => ({
          ...i, sets: [...i.sets, { ...(i.sets.at(-1) ?? { weight: 0, reps: 10 }), done: false }],
        }))}><Plus size={12} /> Add Set</button>
        <button className="btn !py-1 !text-xs" disabled={item.sets.length <= 1}
          onClick={() => edit((i) => ({ ...i, sets: i.sets.slice(0, -1) }))}>Remove Set</button>
      </div>
      <input className="input mt-2" placeholder="Set / rep notes" value={item.note}
        onChange={(e) => edit((i) => ({ ...i, note: e.target.value }))} />
    </div>
  )
}

export default function ExercisePage() {
  const { state, today } = useStore()
  const session = state.sessions.find((s) => s.date === today)!
  const info = muscleInfo(state.sessions, proteinRatio(state, today), today)
  const targetsToday = [...new Set(session.items.flatMap((i) => exerciseById(i.exerciseId).muscles))]
  const [selected, setSelected] = useState<MuscleId>()
  const [picker, setPicker] = useState<{ swapping?: SessionItem }>()
  const [playing, setPlaying] = useState<Exercise>()
  const [restEnd, setRestEnd] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!restEnd) return
    const t = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= restEnd) setRestEnd(0)
    }, 250)
    return () => clearInterval(t)
  }, [restEnd])

  const rest = restEnd ? Math.max(0, Math.ceil((restEnd - now) / 1000)) : 0
  const completed = session.items.filter((i) => i.sets.length && i.sets.every((s) => s.done)).length
  const volume = session.items.reduce((a, i) => a + volumeOf(i.sets), 0)
  const shown = selected ? [selected] : targetsToday

  return (
    <div className="space-y-4">
      <div className="card">
        <h2 className="h2">Today: {session.title}</h2>
        <Body3D info={info} selected={selected} onSelect={setSelected} defaultView="back" height={340} />
        <div className="my-3"><Legend /></div>
        <ul className="space-y-1">
          {shown.map((m) => (
            <li key={m} className="flex items-center justify-between gap-2 text-sm">
              <span><strong>{MUSCLES[m].name}:</strong> {recoveryText(info[m])}</span>
              <StatusBadge status={info[m].status} />
            </li>
          ))}
        </ul>
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <div>
          <h2 className="h2">Workout Tracking List</h2>
          <p className="muted">{completed}/{session.items.length} Exercises Completed · {volume.toLocaleString()} kg volume</p>
        </div>
        <button className="btn ml-auto" disabled={!rest} onClick={() => setRestEnd(0)} title="Skip rest">
          <Timer size={16} /> {rest ? `Rest ${rest}s (skip)` : 'Rest timer'}
        </button>
        <button className="btn btn-primary" onClick={() => setPicker({})}><Plus size={16} /> Add Exercise</button>
      </div>

      <SuggestionBanner />

      {conflicts(session).map((c) => (
        <div key={c.pattern} className="card flex gap-2 !border-amber-300 !bg-amber-50 text-sm">
          <AlertTriangle size={18} className="shrink-0 text-amber-600" />
          <p><strong>Volume overlap:</strong> {c.names.join(' + ')} share the same movement pattern ({PATTERNS[c.pattern].label.toLowerCase()}). Consider swapping one.</p>
        </div>
      ))}

      {session.items.map((item) => (
        <ExerciseCard key={item.uid} item={item}
          onRest={() => { setNow(Date.now()); setRestEnd(Date.now() + REST_SECONDS * 1000) }}
          onSwap={() => setPicker({ swapping: item })}
          onPlay={() => setPlaying(exerciseById(item.exerciseId))} />
      ))}
      {!session.items.length && <p className="muted text-center">No exercises yet. Add one to start.</p>}

      {picker && <Picker swapping={picker.swapping} onClose={() => setPicker(undefined)} />}
      {playing && <MovementPlayer exercise={playing} onClose={() => setPlaying(undefined)} />}
    </div>
  )
}
