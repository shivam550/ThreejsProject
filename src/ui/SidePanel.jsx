import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, useLesson } from '../store'
import { sims, useSimTick } from '../sim'
import { Controls } from './Controls'
import * as Icon from './icons'
import { ErrorBoundary } from './ErrorBoundary'

// Every file in src/diagrams/ is picked up automatically; lessons.js names the one it uses.
const diagramFiles = import.meta.glob(['../diagrams/*.jsx', '!../diagrams/common.jsx'])
const diagramCache = {}
const getDiagram = (name) => (diagramCache[name] ??= lazy(diagramFiles[`../diagrams/${name}.jsx`]))

const NONE = []

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'components', label: 'Components' },
  { id: 'diagram', label: 'Diagram' },
  { id: 'tips', label: 'Ride Tips' },
]

export function SidePanel() {
  const lesson = useLesson()
  const tab = useStore((s) => s.tab)
  const setTab = useStore((s) => s.setTab)
  const panelOpen = useStore((s) => s.panelOpen)

  return (
    <aside
      className={`panel pointer-events-auto flex flex-col ${panelOpen ? 'panel--open' : ''}`}
      style={{ '--accent': lesson.accent }}
      aria-label="Lesson panel"
    >
      <button className="lg:hidden absolute right-3 top-3 tool z-10" onClick={() => useStore.getState().setPanelOpen(false)} aria-label="Close panel">
        <Icon.Close />
      </button>
      <header className="px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md border-[1.5px] border-ink" style={{ background: lesson.accent, color: '#FFF8EC' }}>
            {lesson.number}
          </span>
          <span className="font-mono text-[10.5px] tracking-[0.25em] text-muted uppercase">{lesson.subtitle}</span>
        </div>
        <h2 className="mt-1.5 font-display font-black text-[21px] tracking-[0.06em] uppercase leading-tight">{lesson.title}</h2>
      </header>

      <nav className="px-3 flex gap-1 border-b-2 border-ink/80" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`relative whitespace-nowrap px-2 sm:px-2.5 pt-1.5 pb-2 text-[12px] sm:text-[12.5px] font-semibold tracking-wide transition-colors ${tab === t.id ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {t.label}
            {tab === t.id && <motion.span layoutId="tab-underline" className="absolute left-1.5 right-1.5 -bottom-[2px] h-[4px] rounded-full bg-accent" />}
          </button>
        ))}
      </nav>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 panel-scroll">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${lesson.id}-${tab}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <ErrorBoundary resetKey={`${lesson.id}-${tab}`}>
              {tab === 'overview' && <Overview lesson={lesson} />}
              {tab === 'components' && <Components lesson={lesson} />}
              {tab === 'diagram' && <DiagramTab lesson={lesson} />}
              {tab === 'tips' && <Tips lesson={lesson} />}
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </div>

      <section className="border-t-2 border-ink/80 px-5 pt-3 pb-4 bg-paper/60 rounded-b-[18px]">
        <h3 className="section-h mb-2.5">Experiment</h3>
        <Controls />
      </section>
    </aside>
  )
}

function useActiveStep(lesson) {
  const read = () => lesson.activeStep(sims[lesson.id], useStore.getState().controls[lesson.id])
  const [i, setI] = useState(read)
  useEffect(() => {
    const id = setInterval(() => setI(read()), 80)
    return () => clearInterval(id)
  }, [lesson])
  return i
}

function Overview({ lesson }) {
  const active = useActiveStep(lesson)
  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink/90">{lesson.intro}</p>
      <div>
        <h3 className="section-h mb-2">How it works</h3>
        <ol className="space-y-1.5">
          {lesson.steps.map((st, i) => (
            <li key={st.title} className={`step ${i === active ? 'step--on' : ''}`}>
              <span className="step-n">{i + 1}</span>
              <div>
                <div className="font-semibold text-[13.5px] flex items-center gap-2">
                  {st.title}
                  {i === active && <span className="live-dot" title="Happening now" />}
                </div>
                <div className="text-[12.5px] text-ink/75 leading-snug">{st.body}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h3 className="section-h mb-2">Try this</h3>
        <ul className="space-y-2">
          {lesson.experiments.map((e) => (
            <li key={e} className="flex gap-2.5 text-[12.5px] leading-snug">
              <span className="mt-[3px] h-3 w-3 shrink-0 rotate-45 rounded-[2px] border-[1.5px] border-ink bg-accent" />
              <span>{e}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="fact">
        <span className="font-mono text-[10px] tracking-[0.25em] font-bold">DID YOU KNOW</span>
        <p className="mt-1 text-[13px] leading-snug">{lesson.fact}</p>
      </div>
    </div>
  )
}

function Components({ lesson }) {
  const selected = useStore((s) => s.selectedPart)
  const explored = useStore((s) => s.explored[lesson.id]) || NONE
  const refs = useRef({})
  useEffect(() => {
    if (selected) refs.current[selected]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  return (
    <div>
      <p className="text-[12.5px] text-muted mb-3">
        Click a part in the scene, the diagram or this list. {explored.length}/{lesson.parts.length} explored.
      </p>
      <ul className="space-y-1.5">
        {lesson.parts.map((p) => {
          const on = selected === p.id
          return (
            <li key={p.id} ref={(el) => (refs.current[p.id] = el)}>
              <button
                className={`comp ${on ? 'comp--on' : ''}`}
                onClick={() => useStore.getState().selectPart(on ? null : p.id)}
                onPointerEnter={() => useStore.getState().setHovered(p.id)}
                onPointerLeave={() => useStore.getState().setHovered(null)}
              >
                <span className="comp-swatch" style={{ background: p.color }} />
                <span className="flex-1 text-left">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-[13.5px]">{p.name}</span>
                    {explored.includes(p.id) && <span className="text-[10px] font-mono font-bold text-teal">✓</span>}
                  </span>
                  <span className="block text-[12.5px] text-ink/70 leading-snug">{p.summary}</span>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="comp-detail">{p.detail}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function DiagramTab({ lesson }) {
  useSimTick(true)
  const D = getDiagram(lesson.diagram)
  const selected = useStore((s) => s.selectedPart)
  const part = lesson.parts.find((p) => p.id === selected)
  return (
    <div>
      <div className="diagram-frame">
        <Suspense fallback={<div className="h-64" />}>
          <D />
        </Suspense>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {(lesson.legend || []).map(([n, c]) => (
          <span key={n} className="flex items-center gap-1.5 text-[11.5px] font-medium">
            <span className="w-5 h-[4px] rounded-full" style={{ background: `repeating-linear-gradient(90deg, ${c} 0 6px, transparent 6px 9px)` }} />
            {n}
          </span>
        ))}
      </div>
      <div className="mt-3 text-[12.5px] leading-snug min-h-[3.2em]">
        {part ? (
          <>
            <span className="font-semibold">{part.name}:</span> {part.summary}
          </>
        ) : (
          <span className="text-muted">This live schematic mirrors the 3D scene. Click any part in either view to highlight it in both.</span>
        )}
      </div>
    </div>
  )
}

function Tips({ lesson }) {
  return (
    <ol className="space-y-2.5">
      {lesson.tips.map((t, i) => (
        <motion.li key={t.title} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="tip">
          <span className="tip-n">{String(i + 1).padStart(2, '0')}</span>
          <div>
            <div className="font-semibold text-[13.5px]">{t.title}</div>
            <div className="text-[12.5px] text-ink/75 leading-snug mt-0.5">{t.body}</div>
          </div>
        </motion.li>
      ))}
    </ol>
  )
}
