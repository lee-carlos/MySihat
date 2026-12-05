import { useEffect, useState } from 'react'
import { Dumbbell, HeartPulse, LayoutDashboard, UserRound, Utensils } from 'lucide-react'
import Onboarding from './pages/Onboarding'
import Overview from './pages/Overview'
import FoodPage from './pages/FoodPage'
import ExercisePage from './pages/ExercisePage'
import ProfilePage from './pages/ProfilePage'
import { addEvent, useStore } from './lib/store'

const PAGES = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'food', label: 'Food', icon: Utensils },
  { id: 'exercise', label: 'Exercise', icon: Dumbbell },
  { id: 'profile', label: 'Profile', icon: UserRound },
] as const
type PageId = (typeof PAGES)[number]['id']

// The page lives in the URL hash, so refresh and the back button work on GitHub Pages.
const readHash = (): PageId => PAGES.find((p) => `#${p.id}` === location.hash)?.id ?? 'overview'

export default function App() {
  const { state, update } = useStore()
  const [page, setPage] = useState<PageId>(readHash)
  const [setup, setSetup] = useState(false)

  useEffect(() => {
    const onHash = () => setPage(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id: PageId) => { location.hash = id; setPage(id); window.scrollTo(0, 0) }

  if (!state.onboarded || setup) {
    return <Onboarding onDone={() => { setSetup(false); update((s) => addEvent(s, 'Welcome to MySihat.')); go('overview') }} />
  }

  const nav = (mobile: boolean) => PAGES.map(({ id, label, icon: Icon }) => (
    <button key={id} onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}
      className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium
        ${mobile ? 'flex-1 flex-col !gap-0.5 !text-xs' : ''}
        ${page === id ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:text-slate-900'}`}>
      <Icon size={18} />{label}
    </button>
  ))

  return (
    <div className="min-h-screen pb-24 md:pb-6">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2">
          <span className="flex items-center gap-1.5 text-lg font-bold"><HeartPulse className="text-emerald-600" />MySihat</span>
          <nav className="hidden gap-1 md:flex">{nav(false)}</nav>
          <button className="h-9 w-9 cursor-pointer rounded-full bg-emerald-600 font-bold text-white" onClick={() => go('profile')}
            aria-label="Open profile">{state.profile.name.charAt(0).toUpperCase()}</button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        {page === 'overview' && <Overview />}
        {page === 'food' && <FoodPage editTargets={() => go('profile')} />}
        {page === 'exercise' && <ExercisePage />}
        {page === 'profile' && <ProfilePage rerun={() => setSetup(true)} />}
        <p className="mt-6 text-center text-xs text-slate-400">
          MySihat is non-diagnostic. All recovery, readiness and nutrition figures are educational wellbeing estimates.
        </p>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white p-1 md:hidden">{nav(true)}</nav>
    </div>
  )
}
