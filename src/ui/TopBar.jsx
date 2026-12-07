import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore, useLesson } from '../store'
import { LESSONS, groupLabel } from '../lessons'

export function TitleBlock() {
  return (
    <div className="pointer-events-auto select-none">
      <h1 className="font-display font-black text-ink text-[15px] sm:text-[26px] leading-[1.25] sm:leading-none tracking-[0.2em] sm:tracking-[0.32em] uppercase max-w-[170px] sm:max-w-none">
        Throttle <span className="text-accent">to</span> Tarmac
      </h1>
      <p className="mt-1.5 sm:mt-2 font-mono text-[8.5px] sm:text-[10.5px] tracking-[0.3em] sm:tracking-[0.42em] text-muted">DISCOVER · EXPERIMENT · RIDE</p>
    </div>
  )
}

export function ProgressCard() {
  const lesson = useLesson()
  const explored = useStore((s) => s.explored)
  const inGroup = LESSONS.filter((l) => l.group === lesson.group)
  const total = inGroup.reduce((n, l) => n + l.parts.length, 0)
  const done = inGroup.reduce((n, l) => n + (explored[l.id]?.length || 0), 0)
  const dots = inGroup.flatMap((l) => l.parts.map((p) => (explored[l.id] || []).includes(p.id)))
  return (
    <div className="card px-3 py-2 sm:px-4 sm:py-2.5 min-w-[140px] sm:min-w-[168px]" title={`${inGroup.length} lessons in this group · click parts to explore them`}>
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-display font-extrabold tracking-[0.2em] text-[12px] uppercase">{groupLabel(lesson.group)}</span>
        <span className="font-mono font-bold text-[14px]">
          <motion.span key={done} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block text-accent">
            {done}
          </motion.span>
          /{total}
        </span>
      </div>
      {dots.length <= 12 ? (
        <div className="mt-2 flex gap-[3px]">
          {dots.map((d, i) => (
            <span key={i} className={`h-[7px] flex-1 rounded-full border border-ink/70 ${d ? 'bg-accent' : 'bg-paper'}`} />
          ))}
        </div>
      ) : (
        <div className="mt-2 h-[8px] rounded-full border-[1.5px] border-ink/80 bg-paper overflow-hidden">
          <motion.div className="h-full bg-accent" animate={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
    </div>
  )
}

export function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const date = now
    .toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase()
    .replace(/,/g, '')
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return (
    <div className="card px-4 py-2.5 text-right hidden sm:block">
      <div className="font-mono text-[10.5px] tracking-[0.2em] text-muted">{date}</div>
      <div className="font-mono font-bold text-[18px] leading-tight tabular-nums">{time}</div>
    </div>
  )
}
