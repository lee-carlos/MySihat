import { useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Quaternion, Vector3, type Group } from 'three'
import { Pause, Play } from 'lucide-react'
import { PATTERNS, type Anim, type Exercise } from '../data/exercises'
import { Modal } from './ui'

// A pose is six joints seen from the side: [x forward, y up, z sideways for one side].
type P = [number, number, number]
interface Pose { head: P; sh: P; el: P; ha: P; hip: P; knee: P; ank: P }

const STAND: Pose = {
  head: [0, 1.75, 0], sh: [0, 1.4, 0.28], el: [0, 0.95, 0.32], ha: [0.02, 0.52, 0.34],
  hip: [0, 0.6, 0.15], knee: [0, -0.15, 0.17], ank: [0, -0.9, 0.18],
}
const SEATED: Pose = { ...STAND, head: [0, 1.35, 0], sh: [0, 1.0, 0.28], hip: [0, 0.2, 0.15], knee: [0.65, 0.2, 0.18], ank: [0.7, -0.55, 0.18] }
const LYING: Pose = {
  head: [-1, 0.1, 0], sh: [-0.65, 0, 0.3], el: [-0.65, -0.1, 0.65], ha: [-0.65, 0.35, 0.5],
  hip: [0.1, 0, 0.15], knee: [0.65, 0.2, 0.2], ank: [0.7, -0.6, 0.22],
}
const PLANK: Pose = {
  head: [0.85, 0.05, 0], sh: [0.55, -0.1, 0.28], el: [0.55, -0.55, 0.3], ha: [0.95, -0.55, 0.3],
  hip: [-0.2, -0.25, 0.15], knee: [-0.75, -0.4, 0.17], ank: [-1.25, -0.55, 0.18],
}

const HANG: Pose = { ...STAND, head: [0, 1.5, 0], sh: [0, 1.15, 0.28], el: [0.05, 1.65, 0.45], ha: [0.08, 2.15, 0.5], hip: [0, 0.35, 0.15], knee: [0, -0.3, 0.17], ank: [-0.45, -0.65, 0.18] }
const PUSH: Pose = { head: [0.9, 0.15, 0], sh: [0.55, 0, 0.3], el: [0.55, -0.45, 0.34], ha: [0.55, -0.92, 0.34], hip: [-0.2, -0.3, 0.15], knee: [-0.75, -0.55, 0.17], ank: [-1.25, -0.8, 0.18] }
const BENT: Pose = { ...STAND, head: [0.85, 1.05, 0], sh: [0.55, 0.85, 0.28], el: [0.55, 0.4, 0.3], ha: [0.55, -0.05, 0.3], hip: [-0.3, 0.55, 0.15], knee: [0.08, -0.15, 0.17] }
const PRESSER: Pose = { head: [-0.9, 0.75, 0], sh: [-0.65, 0.45, 0.28], el: [-0.5, 0.05, 0.34], ha: [-0.2, -0.1, 0.32], hip: [-0.2, -0.35, 0.15], knee: [0.1, 0.35, 0.2], ank: [0.6, 0.15, 0.2] }

const mix = (base: Pose, change: Partial<Pose>): Pose => ({ ...base, ...change })

const MOVES: Record<Anim, [Pose, Pose]> = {
  pulldown: [mix(SEATED, { el: [0.1, 1.45, 0.5], ha: [0.15, 1.9, 0.65] }), mix(SEATED, { el: [-0.1, 0.55, 0.45], ha: [0.1, 1.05, 0.55] })],
  row: [mix(SEATED, { el: [0.4, 0.8, 0.25], ha: [0.8, 0.65, 0.15] }), mix(SEATED, { el: [-0.35, 0.6, 0.3], ha: [0.12, 0.6, 0.15] })],
  pullup: [HANG, { ...HANG, head: [0, 2.1, 0], sh: [0, 1.75, 0.28], el: [0.05, 1.4, 0.55], hip: [0, 0.95, 0.15], knee: [0, 0.3, 0.17], ank: [-0.45, -0.05, 0.18] }],
  pushup: [PUSH, mix(PUSH, { head: [0.9, -0.3, 0], sh: [0.55, -0.45, 0.3], el: [0.2, -0.55, 0.5], hip: [-0.2, -0.6, 0.15], knee: [-0.75, -0.7, 0.17] })],
  bentrow: [BENT, mix(BENT, { el: [0.15, 1.0, 0.35], ha: [0.35, 0.6, 0.3] })],
  straightarm: [mix(STAND, { el: [0.4, 1.6, 0.3], ha: [0.8, 1.8, 0.3] }), mix(STAND, { el: [0.15, 0.95, 0.32], ha: [0.25, 0.5, 0.34] })],
  legpress: [PRESSER, mix(PRESSER, { knee: [0.45, 0.2, 0.2], ank: [1.05, 0.65, 0.2] })],
  curl: [STAND, mix(STAND, { ha: [0.32, 1.3, 0.34] })],
  press: [mix(LYING, {}), mix(LYING, { el: [-0.65, 0.4, 0.4], ha: [-0.65, 0.85, 0.35] })],
  overhead: [mix(STAND, { el: [0.05, 1.1, 0.65], ha: [0.08, 1.55, 0.65] }), mix(STAND, { el: [0, 1.85, 0.4], ha: [0, 2.28, 0.28] })],
  raise: [STAND, mix(STAND, { el: [0.03, 1.35, 0.75], ha: [0.08, 1.35, 1.18] })],
  pushdown: [mix(STAND, { el: [0.02, 0.95, 0.3], ha: [0.42, 1.12, 0.2] }), mix(STAND, { el: [0.02, 0.95, 0.3], ha: [0.12, 0.52, 0.22] })],
  facepull: [mix(STAND, { el: [0.45, 1.4, 0.3], ha: [0.9, 1.45, 0.12] }), mix(STAND, { el: [-0.1, 1.5, 0.7], ha: [0.18, 1.75, 0.35] })],
  squat: [
    mix(STAND, { el: [-0.15, 1.05, 0.5], ha: [-0.05, 1.45, 0.45] }),
    { head: [0.3, 1.12, 0], sh: [0.15, 0.8, 0.28], el: [-0.05, 0.45, 0.5], ha: [0.08, 0.85, 0.45], hip: [-0.4, 0.05, 0.15], knee: [0.28, -0.15, 0.22], ank: [0, -0.9, 0.2] },
  ],
  hinge: [STAND, mix(STAND, { head: [0.85, 1.05, 0], sh: [0.55, 0.85, 0.28], el: [0.55, 0.4, 0.3], ha: [0.55, -0.05, 0.3], hip: [-0.3, 0.55, 0.15], knee: [0.08, -0.15, 0.17] })],
  thrust: [
    mix(LYING, { head: [-0.8, 0.35, 0], sh: [-0.55, 0.1, 0.3], el: [-0.25, -0.1, 0.45], ha: [0, -0.15, 0.35], hip: [0.05, -0.45, 0.15] }),
    mix(LYING, { head: [-0.9, 0.3, 0], sh: [-0.55, 0.1, 0.3], el: [-0.25, 0.1, 0.45], ha: [0.05, 0.2, 0.35], hip: [0.1, 0.12, 0.15] }),
  ],
  calf: [STAND, mix(STAND, { head: [0, 1.97, 0], sh: [0, 1.62, 0.28], el: [0, 1.17, 0.32], ha: [0.02, 0.74, 0.34], hip: [0, 0.82, 0.15], knee: [0, 0.07, 0.17], ank: [0, -0.68, 0.18] })],
  plank: [PLANK, mix(PLANK, { hip: [-0.2, -0.2, 0.15] })],
  wrist: [mix(SEATED, { el: [0.15, 0.5, 0.25], ha: [0.6, 0.35, 0.25] }), mix(SEATED, { el: [0.15, 0.5, 0.25], ha: [0.58, 0.62, 0.25] })],
  legcurl: [
    mix(PLANK, { head: [0.95, 0.05, 0], sh: [0.6, -0.05, 0.28], el: [0.75, -0.35, 0.35], ha: [1.05, -0.35, 0.3], hip: [-0.15, -0.05, 0.15], knee: [-0.75, -0.05, 0.17], ank: [-1.35, -0.05, 0.18] }),
    mix(PLANK, { head: [0.95, 0.05, 0], sh: [0.6, -0.05, 0.28], el: [0.75, -0.35, 0.35], ha: [1.05, -0.35, 0.3], hip: [-0.15, -0.05, 0.15], knee: [-0.75, -0.05, 0.17], ank: [-0.65, 0.52, 0.18] }),
  ],
}

// Limbs to draw: [from, to, thickness, from is on the centre line, to is on the centre line]
const LIMBS: [keyof Pose, keyof Pose, number][] = [
  ['sh', 'el', 0.07], ['el', 'ha', 0.055], ['sh', 'hip', 0.1], ['hip', 'knee', 0.1], ['knee', 'ank', 0.075],
]
const UP = new Vector3(0, 1, 0)

function Stickman({ anim, playing }: { anim: Anim; playing: boolean }) {
  const root = useRef<Group>(null)
  const time = useRef(0)
  const [a, b] = MOVES[anim]

  useFrame((_, dt) => {
    if (playing) time.current += dt
    const t = (1 - Math.cos(time.current * 2)) / 2 // smooth 0 → 1 → 0
    const at = (j: keyof Pose, side: number) => new Vector3(
      a[j][0] + (b[j][0] - a[j][0]) * t,
      a[j][1] + (b[j][1] - a[j][1]) * t,
      (a[j][2] + (b[j][2] - a[j][2]) * t) * side,
    )
    const parts = root.current?.children
    if (!parts) return
    let i = 0
    const bone = (from: Vector3, to: Vector3) => {
      const part = parts[i++]
      const dir = to.clone().sub(from)
      part.position.copy(from).addScaledVector(dir, 0.5)
      part.scale.y = dir.length()
      part.quaternion.copy(new Quaternion().setFromUnitVectors(UP, dir.normalize()))
    }
    for (const side of [1, -1]) for (const [from, to] of LIMBS) bone(at(from, side), at(to, side))
    bone(at('sh', 1), at('sh', -1))
    bone(at('hip', 1), at('hip', -1))
    parts[i++].position.copy(at('head', 1))
    parts[i++].position.copy(at('ha', 1))
    parts[i++].position.copy(at('ha', -1))
  })

  return (
    <group ref={root}>
      {[1, -1].flatMap((side) => LIMBS.map(([from, , r]) => (
        <mesh key={`${side}${from}${r}`}>
          <cylinderGeometry args={[r, r, 1, 14]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
      )))}
      {[0, 1].map((k) => (
        <mesh key={k}><cylinderGeometry args={[0.07, 0.07, 1, 14]} /><meshStandardMaterial color="#64748b" /></mesh>
      ))}
      <mesh><sphereGeometry args={[0.19, 24, 24]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      {[0, 1].map((k) => (
        <mesh key={`h${k}`}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color="#10b981" /></mesh>
      ))}
    </group>
  )
}

const CARDS = [
  ['do', 'What to Do'], ['ensure', 'What to Make Sure'], ['check', 'What to Double Check'],
  ['breathe', 'How to Breathe'], ['avoid', 'What to Avoid'], ['rom', 'How to Maximize ROM'],
] as const

export default function MovementPlayer({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const [playing, setPlaying] = useState(true)
  const coach = { ...PATTERNS[exercise.pattern].coach, ...exercise.tips }
  return (
    <Modal title={exercise.name} onClose={onClose}>
      <div className="h-64 rounded-xl bg-slate-50">
        <Canvas camera={{ position: [2, 1.1, 4.2], fov: 48 }} onCreated={({ camera }) => camera.lookAt(0, 0.45, 0)}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[3, 4, 5]} intensity={1.5} />
          <Stickman anim={exercise.anim} playing={playing} />
          <gridHelper args={[4, 8, '#e2e8f0', '#e2e8f0']} position={[0, -0.97, 0]} />
        </Canvas>
      </div>
      <div className="my-2 flex items-center justify-between gap-2">
        <button className="btn" onClick={() => setPlaying(!playing)}>
          {playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}
        </button>
        <span className="text-xs text-slate-400">Simplified movement illustration</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {CARDS.map(([key, title]) => (
          <div key={key} className="rounded-xl border border-slate-200 p-3">
            <h3 className="text-xs font-semibold text-emerald-700 uppercase">{title}</h3>
            <p className="text-sm">{coach[key]}</p>
          </div>
        ))}
      </div>
    </Modal>
  )
}
