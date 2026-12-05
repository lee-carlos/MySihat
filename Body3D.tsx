import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { MuscleId } from '../types'
import { MUSCLE_IDS, MUSCLES, STATUS } from '../data/muscles'
import type { MuscleInfo } from '../lib/calc'

type V = [number, number, number]

// Neutral mannequin: [position, radius, length, tilt]
const BASE: [V, number, number, number][] = [
  [[0, 1.45, 0], 0.09, 0.16, 0],
  [[0, 0.9, 0], 0.3, 0.55, 0],
  [[0, 0.25, 0], 0.27, 0.16, 0],
  ...[-1, 1].flatMap((s): [V, number, number, number][] => [
    [[s * 0.56, 0.97, 0], 0.095, 0.42, s * 0.14],
    [[s * 0.68, 0.37, 0], 0.075, 0.48, s * 0.15],
    [[s * 0.74, -0.03, 0], 0.065, 0.08, s * 0.15],
    [[s * 0.22, -0.37, 0], 0.145, 0.66, s * 0.03],
    [[s * 0.25, -1.23, 0], 0.095, 0.66, s * 0.02],
    [[s * 0.26, -1.72, 0.08], 0.085, 0.1, 0],
  ]),
]

// Muscle shapes: [position, scale] of a squashed sphere. Mirrored when x is not 0.
const SHAPES: Record<MuscleId, [V, V][]> = {
  pectorals: [[[0.16, 1.13, 0.23], [0.19, 0.14, 0.1]]],
  deltoids: [[[0.47, 1.26, 0], [0.15, 0.17, 0.15]]],
  biceps: [[[0.56, 0.99, 0.07], [0.085, 0.2, 0.075]]],
  triceps: [[[0.56, 0.99, -0.07], [0.09, 0.22, 0.075]]],
  forearms: [[[0.675, 0.43, 0], [0.095, 0.24, 0.095]]],
  lats: [[[0.17, 0.82, -0.23], [0.16, 0.3, 0.1]], [[0.12, 1.17, -0.23], [0.13, 0.15, 0.09]]],
  abs: [0.88, 0.69, 0.5].map((y): [V, V] => [[0.085, y, 0.27], [0.08, 0.085, 0.055]]),
  quadriceps: [[[0.22, -0.34, 0.09], [0.125, 0.38, 0.095]]],
  hamstrings: [[[0.22, -0.42, -0.09], [0.12, 0.34, 0.09]]],
  glutes: [[[0.12, 0.18, -0.18], [0.145, 0.17, 0.13]]],
  calves: [[[0.25, -1.1, -0.065], [0.095, 0.25, 0.08]]],
}

interface Props {
  info: Record<MuscleId, MuscleInfo>
  selected?: MuscleId
  onSelect: (id: MuscleId) => void
  defaultView?: 'front' | 'back'
  height?: number
}

function Figure({ info, selected, onSelect, angle }: Props & { angle: React.MutableRefObject<number> }) {
  const group = useRef<Group>(null)
  useFrame(() => {
    if (group.current) group.current.rotation.y += (angle.current - group.current.rotation.y) * 0.15
  })
  return (
    <group ref={group} rotation={[0, angle.current, 0]}>
      <mesh position={[0, 1.76, 0]}>
        <sphereGeometry args={[0.21, 32, 32]} />
        <meshStandardMaterial color="#d5dce6" />
      </mesh>
      {BASE.map(([pos, r, len, tilt], i) => (
        <mesh key={i} position={pos} rotation={[0, 0, tilt]} scale={[1, 1, i === 1 || i === 2 ? 0.7 : 1]}>
          <capsuleGeometry args={[r, len, 8, 20]} />
          <meshStandardMaterial color="#d5dce6" />
        </mesh>
      ))}
      {MUSCLE_IDS.flatMap((id) =>
        SHAPES[id].flatMap(([pos, scale], i) =>
          [1, -1].map((side) => (
            <mesh key={`${id}${i}${side}`} position={[pos[0] * side, pos[1], pos[2]]} scale={scale}
              onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onSelect(id) }}
              onPointerOver={() => (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}>
              <sphereGeometry args={[1, 24, 24]} />
              <meshStandardMaterial color={STATUS[info[id].status].color}
                emissive={STATUS[info[id].status].color} emissiveIntensity={selected === id ? 0.6 : 0.05} />
            </mesh>
          )),
        ),
      )}
    </group>
  )
}

class WebGLGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed
      ? <p className="muted p-6 text-center">3D view is not available on this device. Use the muscle buttons below.</p>
      : this.props.children
  }
}

export default function Body3D(props: Props) {
  const { info, selected, onSelect, defaultView = 'front', height = 420 } = props
  const [view, setView] = useState(defaultView)
  const angle = useRef(defaultView === 'back' ? Math.PI : 0)
  const drag = useRef<number | null>(null)

  const show = (v: 'front' | 'back') => {
    setView(v)
    // turn to the nearest equivalent angle
    const goal = v === 'back' ? Math.PI : 0
    angle.current = goal + Math.round((angle.current - goal) / (2 * Math.PI)) * 2 * Math.PI
  }
  useEffect(() => () => { document.body.style.cursor = '' }, [])

  return (
    <div>
      <div className="mb-2 flex justify-center gap-2">
        {(['front', 'back'] as const).map((v) => (
          <button key={v} className={`btn ${view === v ? 'btn-primary' : ''}`} onClick={() => show(v)}>
            {v === 'front' ? 'Front' : 'Back'}
          </button>
        ))}
      </div>
      <div style={{ height, touchAction: 'pan-y' }} className="cursor-grab"
        onPointerDown={(e) => (drag.current = e.clientX)}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (drag.current === null) return
          angle.current += (e.clientX - drag.current) * 0.012
          drag.current = e.clientX
        }}>
        <WebGLGuard>
          <Canvas camera={{ position: [0, 0, 5.4], fov: 40 }} dpr={[1, 2]}>
            <ambientLight intensity={1.4} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <directionalLight position={[-3, 2, -5]} intensity={1.1} />
            <Figure {...props} angle={angle} />
          </Canvas>
        </WebGLGuard>
      </div>
      <p className="mb-2 text-center text-xs text-slate-400">Drag to rotate 360°. Tap a muscle for details.</p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {MUSCLE_IDS.map((id) => (
          <button key={id} onClick={() => onSelect(id)}
            className={`chip cursor-pointer ${selected === id ? '!bg-slate-800 !text-white' : ''}`}>
            <span className="h-2 w-2 rounded-full" style={{ background: STATUS[info[id].status].color }} />
            {MUSCLES[id].name}
          </button>
        ))}
      </div>
    </div>
  )
}
