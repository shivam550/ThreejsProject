import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store'
import { LESSONS, GROUPS } from '../lessons'
import { THUMBS } from './thumbs'
import * as Icon from './icons'

export function LessonPicker() {
  const lessonId = useStore((s) => s.lessonId)
  const group = useStore((s) => s.group)
  const explored = useStore((s) => s.explored)
  const { setLesson, stepLesson, setGroup } = useStore.getState()
  const list = group === 'all' ? LESSONS : LESSONS.filter((l) => l.group === group)
  const strip = useRef()
  useEffect(() => {
    strip.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
  }, [lessonId, group])

  return (
    <div className="card pointer-events-auto flex items-stretch gap-2 p-2 max-w-full">
      <div className="flex flex-col justify-between gap-1.5 shrink-0 w-[138px]">
        <GroupSelect value={group} onChange={setGroup} />
        <div className="flex gap-1.5">
          <button className="tool flex-1" onClick={() => stepLesson(-1)} aria-label="Previous lesson">
            <Icon.Chevron dir="left" />
          </button>
          <button className="tool flex-1" onClick={() => stepLesson(1)} aria-label="Next lesson">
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
        <AnimatePresence initial={false}>
          {list.map((l) => {
            const on = l.id === lessonId
            const n = explored[l.id]?.length || 0
            return (
              <motion.button
                layout
                key={l.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setLesson(l.id)}
                className={`lesson ${on ? 'lesson--on' : ''}`}
                style={{ '--accent': l.accent }}
                aria-current={on}
              >
                <span className="lesson-thumb" style={{ background: on ? `${l.accent}26` : undefined }}>
                  {THUMBS[l.id]}
                </span>
                <span className="flex flex-col items-start min-w-0">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-muted">LESSON {l.number}</span>
                  <span className="font-display font-extrabold text-[12.5px] tracking-[0.06em] uppercase whitespace-nowrap">{l.short}</span>
                  <span className="mt-1 flex items-center gap-1.5">
                    <span className="h-[5px] w-14 rounded-full bg-ink/10 overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${(n / l.parts.length) * 100}%`, background: l.accent }} />
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      {n}/{l.parts.length}
                    </span>
                  </span>
                </span>
                {on && <motion.span layoutId="lesson-ring" className="lesson-ring" />}
              </motion.button>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

function GroupSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [])
  const opts = [{ id: 'all', label: 'All lessons' }, ...GROUPS]
  const cur = opts.find((o) => o.id === value)
  return (
    <div className="relative" ref={ref}>
      <button className="select" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}>
        <span className="truncate">{cur.label}</span>
        <Icon.Chevron dir="down" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="card absolute bottom-[calc(100%+6px)] left-0 w-[180px] p-1 z-50"
          >
            {opts.map((o) => {
              const count = o.id === 'all' ? LESSONS.length : LESSONS.filter((l) => l.group === o.id).length
              return (
                <li key={o.id}>
                  <button
                    role="option"
                    aria-selected={o.id === value}
                    className={`w-full flex justify-between items-center px-2.5 py-1.5 rounded-lg text-[12.5px] font-semibold hover:bg-ink/5 ${o.id === value ? 'bg-ink/8' : ''}`}
                    onClick={() => {
                      onChange(o.id)
                      setOpen(false)
                    }}
                  >
                    {o.label}
                    <span className="font-mono text-[10.5px] text-muted">{count}</span>
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
