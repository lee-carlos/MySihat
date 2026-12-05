import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Camera, Mic, Plus, Square } from 'lucide-react'
import { BUILDER, FOODS, foodById, PRESET_IDS, SCAN_ITEMS } from '../data/foods'
import { dayTotals, recommendMeals, sumNutrients, targets } from '../lib/calc'
import { addFoods, useStore } from '../lib/store'
import { parseSpeech } from '../lib/voice'
import type { Food, Meal } from '../types'
import { Modal } from './ui'

type Add = (items: { food: Food; portion: number }[], via: string) => void

const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']
const TABS = ['Recommended', 'Voice Log', 'FoodScan', 'Presets'] as const

export const macroLine = (f: Food, portion = 1) =>
  `${Math.round(f.kcal * portion)} kcal | ${Math.round(f.protein * portion)}g protein | ${Math.round(f.sugar * portion)}g sugar`

const DiaryDate = createContext('')

/** Sugar Guard message for what is about to be added. */
function SugarAlert({ sugar }: { sugar: number }) {
  const { state } = useStore()
  const date = useContext(DiaryDate)
  const cap = targets(state.profile, state.overrides).sugar
  const after = dayTotals(state.foodLog, date).sugar + sugar
  if (after < cap * 0.8) return null
  const over = after > cap
  return (
    <p className={`rounded-lg p-2 text-sm ${over ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
      Sugar Guard: this brings the day to {Math.round(after)}g of your {cap}g cap{over ? ' (over the limit).' : ' (close to the limit).'}
    </p>
  )
}

function Row({ food, portion = 1, note, onAdd }: { food: Food; portion?: number; note?: string; onAdd: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
      <div>
        <p className="text-sm font-semibold">{food.name}</p>
        <p className="text-xs text-slate-500">{food.serving} · {macroLine(food, portion)}</p>
        {note && <p className="mt-1 text-xs text-emerald-700">{note}</p>}
      </div>
      <button className="btn btn-primary shrink-0" onClick={onAdd}><Plus size={14} /> Add</button>
    </div>
  )
}

function Recommended({ add }: { add: Add }) {
  const { state, today } = useStore()
  return (
    <div className="space-y-2">
      <p className="muted">Based on today's remaining protein, calories, sugar headroom and muscle recovery.</p>
      {recommendMeals(state, today).map(({ food, reason }) => (
        <Row key={food.id} food={food} note={reason} onAdd={() => add([{ food, portion: 1 }], 'Recommendation')} />
      ))}
    </div>
  )
}

const SAMPLES = [
  'I had two boiled eggs and a glass of teh tarik',
  'Saya makan nasi lemak dengan teh o kosong',
  'Aku makan setengah porsi mie goreng dan satu pisang',
]

function Voice({ add }: { add: Add }) {
  const [text, setText] = useState('')
  const [lang, setLang] = useState('en-MY')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const rec = useRef<any>(null)
  const Speech = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
  const items = parseSpeech(text)

  useEffect(() => () => rec.current?.abort(), [])

  const toggle = () => {
    if (listening) return rec.current?.stop()
    const r = new Speech()
    r.lang = lang
    r.onresult = (e: any) => setText(e.results[0][0].transcript)
    r.onerror = () => setError('Could not hear you. Check microphone permission, or type below.')
    r.onend = () => setListening(false)
    rec.current = r
    setError('')
    setListening(true)
    r.start()
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select className="input" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Speech language">
          <option value="en-MY">English</option>
          <option value="ms-MY">Bahasa Melayu</option>
          <option value="id-ID">Bahasa Indonesia</option>
        </select>
        <button className="btn btn-primary shrink-0" disabled={!Speech} onClick={toggle}>
          {listening ? <><Square size={14} /> Stop</> : <><Mic size={14} /> Speak</>}
        </button>
      </div>
      {!Speech && <p className="muted">This browser has no speech recognition. Type or pick a sample instead.</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-1.5">
        {SAMPLES.map((s) => <button key={s} className="chip cursor-pointer text-left" onClick={() => setText(s)}>“{s}”</button>)}
      </div>
      <textarea className="input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you eat?" />
      {text && !items.length && <p className="muted">No known food found. Try the Presets tab.</p>}
      {items.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">Please confirm:</p>
          {items.map(({ food, portion }) => (
            <div key={food.id} className="rounded-lg bg-slate-50 p-2 text-sm">
              {portion} × {food.name} <span className="text-slate-500">({food.serving}) · {macroLine(food, portion)}</span>
            </div>
          ))}
          <SugarAlert sugar={items.reduce((a, i) => a + i.food.sugar * i.portion, 0)} />
          <button className="btn btn-primary w-full" onClick={() => add(items, 'Voice Log')}>Confirm and add</button>
        </div>
      )}
    </div>
  )
}

function Scan({ add }: { add: Add }) {
  const [code, setCode] = useState('')
  const [camera, setCamera] = useState(false)
  const [message, setMessage] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const Detector = (window as any).BarcodeDetector
  const hit = SCAN_ITEMS.find((i) => i.code === code.trim().toUpperCase())

  useEffect(() => {
    if (!camera) return
    let stream: MediaStream | undefined
    let timer: number | undefined
    let stopped = false
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) return stream.getTracks().forEach((t) => t.stop())
        video.current!.srcObject = stream
        await video.current!.play()
        const detector = new Detector()
        timer = window.setInterval(async () => {
          const found = await detector.detect(video.current).catch(() => [])
          if (found[0]) { setCode(found[0].rawValue); setCamera(false) }
        }, 500)
      } catch {
        setMessage('Camera not available. Use a demo card or type the code.')
        setCamera(false)
      }
    })()
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [camera, Detector])

  return (
    <div className="space-y-3">
      <button className="btn w-full" disabled={!Detector} onClick={() => setCamera(!camera)}>
        <Camera size={14} /> {camera ? 'Stop camera' : 'Scan with camera'}
      </button>
      {!Detector && <p className="muted">Live scanning is not supported in this browser. Use a demo card.</p>}
      {camera && <video ref={video} muted playsInline className="w-full rounded-xl bg-black" />}
      {message && <p className="muted">{message}</p>}
      <div className="grid gap-2 sm:grid-cols-3">
        {SCAN_ITEMS.map((i) => (
          <button key={i.code} className="btn !flex-col !items-start text-left" onClick={() => setCode(i.code)}>
            <span className="chip">{i.type} demo</span>
            <span className="text-xs">{i.food.name}</span>
          </button>
        ))}
      </div>
      <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Or type a barcode / QR code" />
      {code && !hit && <p className="muted">This code is not in the demo database.</p>}
      {hit && (
        <div className="space-y-2 rounded-xl border border-slate-200 p-3">
          <p className="font-semibold">{hit.food.name}</p>
          <p className="text-sm text-slate-500">
            {hit.food.serving} · {macroLine(hit.food)} | {hit.food.carbs}g carbs | {hit.food.fat}g fat | {hit.food.sodium}mg sodium
          </p>
          <SugarAlert sugar={hit.food.sugar} />
          <button className="btn btn-primary" onClick={() => add([{ food: hit.food, portion: 1 }], 'FoodScan')}>Add this item</button>
          <p className="pt-1 text-sm font-semibold">Healthier swap</p>
          <Row food={foodById(hit.swap)} onAdd={() => add([{ food: foodById(hit.swap), portion: 1 }], 'FoodScan swap')} />
        </div>
      )}
    </div>
  )
}

function Presets({ add }: { add: Add }) {
  const [query, setQuery] = useState('')
  const [portion, setPortion] = useState(1)
  const [picked, setPicked] = useState<Food[]>([])
  const list = query
    ? FOODS.filter((f) => `${f.name} ${f.aliases.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
    : PRESET_IDS.map(foodById)

  const toggle = (f: Food) => setPicked(picked.includes(f) ? picked.filter((x) => x !== f) : [...picked, f])
  const total = sumNutrients(picked.map((base) => ({ base, portion: 1 })))
  const meal: Food = {
    ...total, id: 'custom', name: picked.map((f) => f.name).join(' + '), serving: 'custom meal',
    vegetarian: false, dairy: false, aliases: [],
  }

  return (
    <div className="space-y-3">
      <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search local foods" />
      <div className="flex items-center gap-2 text-sm">
        Portion:
        {[0.75, 1, 1.35].map((p) => (
          <button key={p} className={`btn ${portion === p ? 'btn-primary' : ''}`} onClick={() => setPortion(p)}>{p}x</button>
        ))}
      </div>
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {list.map((f) => <Row key={f.id} food={f} portion={portion} onAdd={() => add([{ food: f, portion }], 'Preset')} />)}
        {!list.length && <p className="muted">No match. Build it with Smart Add below.</p>}
      </div>
      <div className="space-y-2 rounded-xl bg-slate-50 p-3">
        <p className="text-sm font-semibold">Smart Add: build your plate</p>
        {Object.entries(BUILDER).map(([group, options]) => (
          <div key={group} className="flex flex-wrap items-center gap-1.5">
            <span className="w-14 text-xs text-slate-500">{group}</span>
            {options.map((f) => (
              <button key={f.id} className={`btn !py-1 !text-xs ${picked.includes(f) ? 'btn-primary' : ''}`} onClick={() => toggle(f)}>{f.name}</button>
            ))}
          </div>
        ))}
        {picked.length > 0 && (
          <>
            <p className="text-sm">{macroLine(meal)}</p>
            <SugarAlert sugar={meal.sugar} />
            <button className="btn btn-primary" onClick={() => add([{ food: meal, portion: 1 }], 'Smart Add')}>Add plate</button>
          </>
        )}
      </div>
    </div>
  )
}

export default function AddFoodModal({ date, onClose }: { date: string; onClose: () => void }) {
  const { update } = useStore()
  const hour = new Date().getHours()
  const [meal, setMeal] = useState<Meal>(hour < 11 ? 'Breakfast' : hour < 15 ? 'Lunch' : hour < 18 ? 'Snacks' : 'Dinner')
  const [tab, setTab] = useState<(typeof TABS)[number]>('Recommended')

  const add: Add = (items, via) => {
    update((s) => addFoods(s, items, meal, date, via))
    onClose()
  }
  const View = { Recommended, 'Voice Log': Voice, FoodScan: Scan, Presets }[tab]

  return (
    <Modal title="Add Food" onClose={onClose}>
      <label className="label" htmlFor="meal">Meal</label>
      <select id="meal" className="input mb-3" value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
        {MEALS.map((m) => <option key={m}>{m}</option>)}
      </select>
      <div className="mb-3 grid grid-cols-4 gap-1" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn !px-1 !text-xs ${tab === t ? 'btn-primary' : ''}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      <DiaryDate.Provider value={date}><View add={add} /></DiaryDate.Provider>
    </Modal>
  )
}
