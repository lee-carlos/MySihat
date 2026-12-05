import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { STATUS } from '../data/muscles'
import type { MuscleStatus } from '../types'

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn !p-1.5" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Bar({ label, value, max, unit, color = '#10B981' }:
  { label: string; value: number; max: number; unit: string; color?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-slate-500">{Math.round(value)} / {max} {unit}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full transition-all" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
      </div>
    </div>
  )
}

export function Ring({ score, size = 160 }: { score: number; size?: number }) {
  const r = 52
  const len = 2 * Math.PI * r
  const color = score >= 75 ? '#10B981' : score >= 50 ? '#F59E0B' : '#EF4444'
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Readiness ${score} percent`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={len} strokeDashoffset={len * (1 - score / 100)} transform="rotate(-90 60 60)" />
      <text x="60" y="68" textAnchor="middle" fontSize="26" fontWeight="700" fill="#0F172A">{score}%</text>
    </svg>
  )
}

export function StatusBadge({ status }: { status: MuscleStatus }) {
  const { label, color } = STATUS[status]
  return <span className="chip" style={{ background: `${color}22`, color: '#0F172A' }}>
    <span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}
  </span>
}

export function Legend() {
  return <div className="flex flex-wrap justify-center gap-2">
    {(Object.keys(STATUS) as MuscleStatus[]).map((s) => <StatusBadge key={s} status={s} />)}
  </div>
}
