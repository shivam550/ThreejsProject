import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Background } from './ui/Background'
import { TitleBlock, ProgressCard, Clock } from './ui/TopBar'
import { Toolbar } from './ui/Toolbar'
import { SidePanel } from './ui/SidePanel'
import { LessonPicker } from './ui/LessonPicker'
import { useStore } from './store'
import * as Icon from './ui/icons'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { GaragePanel } from './garage/GaragePanel'
import { BikePicker, PageSwitch, GarageProgress } from './garage/BikePicker'

// three.js + the scenes load in their own chunk, so the UI appears straight away.
const Stage = lazy(() => import('./three/Stage'))

const PANEL_W = 392
const GUTTER = 24

function useDesktop() {
  const q = '(min-width: 1024px)'
  const [d, setD] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setD(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return d
}

export default function App() {
  const desktop = useDesktop()
  const garage = useStore((s) => s.page) === 'garage'
  // centre the diorama in the free area left of the panel and above the lesson picker
  const offset = desktop ? [(PANEL_W + GUTTER) / 2, 40] : [0, 60]

  // Esc: deselect and return to the lesson's starting view
  useEffect(() => {
    const k = (e) => {
      if (e.key !== 'Escape') return
      const st = useStore.getState()
      if (st.panelOpen && !desktop) return st.setPanelOpen(false)
      st.selectPart(null)
      st.resetView()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [desktop])

  return (
    <MotionConfig reducedMotion="user">
    <div className="fixed inset-0 overflow-hidden bg-cream text-ink">
      <Background />
      <ErrorBoundary>
        <Suspense fallback={<Loader />}>
          <Stage offset={offset} />
        </Suspense>
      </ErrorBoundary>

      {/* overlay UI */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-4 top-4 sm:left-6 sm:top-5">
          <TitleBlock />
        </div>
        <div className="absolute right-4 top-4 sm:right-6 sm:top-5 flex gap-2.5 pointer-events-auto">
          {garage ? <GarageProgress /> : <ProgressCard />}
          <Clock />
        </div>

        <div className="absolute left-4 top-[78px] sm:left-6 sm:top-[84px]">
          <PageSwitch />
        </div>

        <div className="absolute left-4 top-[124px] sm:left-6 sm:top-1/2 sm:-translate-y-1/2">
          <Toolbar />
        </div>

        {garage ? <GaragePanel /> : <SidePanel />}

        <div className="absolute left-4 right-4 bottom-4 sm:left-6 sm:bottom-5 lg:right-[calc(392px+48px)] flex flex-col items-start gap-2">
          <Hint />
          {garage ? <BikePicker /> : <LessonPicker />}
        </div>

        {!desktop && (
          <button
            className="tool tool--fab pointer-events-auto absolute right-4 bottom-[132px]"
            onClick={() => useStore.getState().setPanelOpen(true)}
            aria-label="Open lesson panel"
          >
            <Icon.Info />
          </button>
        )}
        <Toast />
      </div>
    </div>
    </MotionConfig>
  )
}

function Loader() {
  return (
    <div className="absolute inset-0 grid place-items-center pointer-events-none" role="status">
      <div className="flex flex-col items-center gap-3 lg:-translate-x-[208px]">
        <svg width="54" height="54" viewBox="0 0 24 24" className="animate-spin [animation-duration:2.4s]" aria-hidden>
          <path
            d="M12 2l1.6 2.6 3-.6.6 3 2.6 1.6-1.4 2.6 1.4 2.6-2.6 1.6-.6 3-3-.6L12 22l-1.6-2.6-3 .6-.6-3L4.2 15.4 5.6 12.8 4.2 10.2l2.6-1.6.6-3 3 .6z"
            fill="#F2B632"
            stroke="#2B2522"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="3.2" fill="#FBF7EE" stroke="#2B2522" strokeWidth="1.4" />
        </svg>
        <span className="font-mono text-[11px] tracking-[0.3em] text-muted">BUILDING DIORAMA…</span>
      </div>
    </div>
  )
}

function Toast() {
  const toast = useStore((s) => s.toast)
  return (
    <div className="absolute left-1/2 top-5 -translate-x-1/2 z-[90]" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="card px-4 py-2 font-semibold text-[13px] whitespace-nowrap"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Hint() {
  return (
    <div className="hidden md:flex items-center gap-3 font-mono text-[10.5px] tracking-[0.12em] text-muted select-none">
      <span>
        <kbd>DRAG</kbd>/<kbd>WASD</kbd> PAN
      </span>
      <span>
        <kbd>Q</kbd>
        <kbd>E</kbd> ROTATE
      </span>
      <span>
        <kbd>SCROLL</kbd> ZOOM
      </span>
      <span>
        <kbd>CLICK</kbd>/<kbd>TAB</kbd> A PART
      </span>
      <span>
        <kbd>ESC</kbd> RESET
      </span>
    </div>
  )
}
