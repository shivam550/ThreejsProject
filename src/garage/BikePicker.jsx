import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../store'
import { BIKES } from './bikes'
import { BikeThumb } from './BikeSvg'
import * as Icon from '../ui/icons'

export function BikePicker() {
  const bikeId = useStore((s) => s.bikeId)
  const seen = useStore((s) => s.seenBikes)
  const quiz = useStore((s) => s.quiz)
  const { setBike, stepBike, setQuiz } = useStore.getState()
  const strip = useRef()
  useEffect(() => {
    strip.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
  }, [bikeId])

  return (
    <div className="card pointer-events-auto flex items-stretch gap-2 p-2 max-w-full">
      <div className="flex flex-col justify-between gap-1.5 shrink-0 w-[138px]">
        <button className={`select ${quiz ? 'select--on' : ''}`} onClick={() => setQuiz(quiz ? null : { step: 0, answers: [] })}>
          <span className="truncate">Find my bike</span>
          <span aria-hidden>?</span>
        </button>
        <div className="flex gap-1.5">
          <button className="tool flex-1" onClick={() => stepBike(-1)} aria-label="Previous bike">
            <Icon.Chevron dir="left" />
          </button>
          <button className="tool flex-1" onClick={() => stepBike(1)} aria-label="Next bike">
            <Icon.Chevron dir="right" />
          </button>
        </div>
      </div>
      <div
        ref={strip}
        className="flex gap-2 overflow-x-auto no-scrollbar py-0.5 pr-0.5"
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY
        }}
      >
        {BIKES.map((b, i) => {
          const on = b.id === bikeId
          return (
            <motion.button
              key={b.id}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setBike(b.id)}
              className={`lesson ${on ? 'lesson--on' : ''}`}
              style={{ '--accent': b.accent }}
              aria-current={on}
            >
              <span className="lesson-thumb" style={{ background: on ? `${b.accent}33` : undefined }}>
                <BikeThumb bike={b} />
              </span>
              <span className="flex flex-col items-start min-w-0">
                <span className="font-mono text-[10px] tracking-[0.2em] text-muted flex items-center gap-1.5">
                  TYPE {String(i + 1).padStart(2, '0')}
                  {seen.includes(b.id) && <span className="text-teal font-bold">✓</span>}
                </span>
                <span className="font-display font-extrabold text-[12.5px] tracking-[0.06em] uppercase whitespace-nowrap">{b.name}</span>
                <span className="mt-0.5 text-[11px] text-muted whitespace-nowrap">{b.tagline}</span>
              </span>
              {on && <motion.span layoutId="bike-ring" className="lesson-ring" />}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

/** Lessons ⇄ Garage switch. */
export function PageSwitch() {
  const page = useStore((s) => s.page)
  const opts = [
    ['lessons', 'How it works'],
    ['garage', 'The Garage'],
  ]
  return (
    <div className="seg pointer-events-auto bg-paper shadow-[0_3px_0_#2B2522]" role="tablist" aria-label="Section">
      {opts.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={page === id} className="seg-btn whitespace-nowrap" onClick={() => useStore.getState().setPage(id)}>
          {page === id && <motion.span layoutId="page-pill" className="seg-pill" style={{ background: '#F28C28' }} transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          <span className={`relative ${page === id ? 'text-[#FFF8EC]' : ''}`}>{label}</span>
        </button>
      ))}
    </div>
  )
}

export function GarageProgress() {
  const seen = useStore((s) => s.seenBikes)
  const n = BIKES.filter((b) => seen.includes(b.id)).length
  return (
    <div className="card px-3 py-2 sm:px-4 sm:py-2.5 min-w-[140px] sm:min-w-[168px]" title="Bike types you have looked at">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-display font-extrabold tracking-[0.2em] text-[12px] uppercase">Garage</span>
        <span className="font-mono font-bold text-[14px]">
          <motion.span key={n} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block text-accent">
            {n}
          </motion.span>
          /{BIKES.length}
        </span>
      </div>
      <div className="mt-2 flex gap-[3px]">
        {BIKES.map((b) => (
          <span key={b.id} className="h-[7px] flex-1 rounded-full border border-ink/70" style={{ background: seen.includes(b.id) ? b.accent : '#FBF7EE' }} />
        ))}
      </div>
    </div>
  )
}
