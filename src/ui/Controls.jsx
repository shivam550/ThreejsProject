import { motion } from 'framer-motion'
import { useStore, useLesson } from '../store'
import { simActions } from '../sim'

export function Controls() {
  const lesson = useLesson()
  const values = useStore((s) => s.controls[lesson.id])
  const set = useStore((s) => s.setControl)

  return (
    <div className="space-y-3">
      {lesson.controls.map((c) => {
        const v = values[c.id]
        if (c.type === 'slider') {
          const pct = ((v - c.min) / (c.max - c.min)) * 100
          const from = c.min < 0 ? 50 : 0 // centred sliders fill from the middle
          return (
            <label key={c.id} className="block">
              <div className="flex justify-between items-baseline mb-1.5">
                <span className="ctl-label">{c.label}</span>
                <span className="font-mono font-bold text-[12.5px] tabular-nums">{c.format ? c.format(v) : v}</span>
              </div>
              <input
                type="range"
                className="slider"
                min={c.min}
                max={c.max}
                step={c.step}
                value={v}
                style={{ '--from': `${Math.min(from, pct)}%`, '--pct': `${Math.max(from, pct)}%`, '--accent': lesson.accent }}
                onChange={(e) => set(c.id, parseFloat(e.target.value))}
                onPointerUp={c.spring ? () => set(c.id, c.default) : undefined}
                onKeyUp={c.spring ? (e) => e.key.startsWith('Arrow') && setTimeout(() => set(c.id, c.default), 400) : undefined}
              />
              {c.ends && (
                <div className="flex justify-between mt-1 text-[11px] text-muted font-medium">
                  <span>{c.ends[0]}</span>
                  <span>{c.ends[1]}</span>
                </div>
              )}
            </label>
          )
        }
        if (c.type === 'switch') {
          return (
            <button key={c.id} className="w-full flex items-center justify-between gap-3 group" role="switch" aria-checked={v} onClick={() => set(c.id, !v)}>
              <span className="text-left">
                <span className="ctl-label block">{c.label}</span>
                {c.hint && <span className="text-[11.5px] text-muted">{c.hint}</span>}
              </span>
              <span className={`switch ${v ? 'switch--on' : ''}`} style={{ '--accent': lesson.accent }}>
                <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} className="switch-knob" />
              </span>
            </button>
          )
        }
        if (c.type === 'segmented') {
          return (
            <div key={c.id} className="flex items-center justify-between gap-3">
              <span className="ctl-label">{c.label}</span>
              <div className="seg">
                {c.options.map((o) => (
                  <button key={o.value} className={`seg-btn ${v === o.value ? 'seg-btn--on' : ''}`} onClick={() => set(c.id, o.value)}>
                    {v === o.value && <motion.span layoutId={`seg-${c.id}`} className="seg-pill" />}
                    <span className="relative">{o.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )
        }
        if (c.type === 'button') {
          return (
            <button key={c.id} className="btn w-full" onClick={() => simActions[c.action]?.()}>
              {c.label}
            </button>
          )
        }
        return null
      })}
    </div>
  )
}
