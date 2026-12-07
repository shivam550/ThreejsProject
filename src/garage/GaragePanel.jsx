import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../store'
import { BIKES, FEATURES, SCORES, QUIZ, getBike, quizResult } from './bikes'
import { BikeSvg, BikeThumb } from './BikeSvg'
import { garage } from './shape'
import { useSimTick } from '../sim'
import { C } from '../theme'
import * as Icon from '../ui/icons'
import { ErrorBoundary } from '../ui/ErrorBoundary'

const NONE = []
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'features', label: 'Features' },
  { id: 'diagram', label: 'Diagram' },
  { id: 'compare', label: 'Compare' },
]

export function GaragePanel() {
  const bike = getBike(useStore((s) => s.bikeId))
  const tab = useStore((s) => s.garageTab)
  const quiz = useStore((s) => s.quiz)
  const panelOpen = useStore((s) => s.panelOpen)
  const idx = BIKES.indexOf(bike) + 1

  return (
    <aside className={`panel pointer-events-auto flex flex-col ${panelOpen ? 'panel--open' : ''}`} style={{ '--accent': bike.accent }} aria-label="Garage panel">
      <button className="lg:hidden absolute right-3 top-3 tool z-10" onClick={() => useStore.getState().setPanelOpen(false)} aria-label="Close panel">
        <Icon.Close />
      </button>
      <header className="px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md border-[1.5px] border-ink" style={{ background: bike.accent, color: C.ink }}>
            {String(idx).padStart(2, '0')}/{BIKES.length}
          </span>
          <span className="font-mono text-[10.5px] tracking-[0.25em] text-muted uppercase">The Garage · Bike types</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.h2
            key={bike.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="mt-1.5 font-display font-black text-[21px] tracking-[0.06em] uppercase leading-tight"
          >
            {bike.name}
            <span className="block mt-0.5 font-sans normal-case tracking-normal font-semibold text-[13px] text-muted">{bike.tagline}</span>
          </motion.h2>
        </AnimatePresence>
      </header>

      {!quiz && (
        <nav className="px-3 flex gap-1 border-b-2 border-ink/80" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => useStore.getState().setGarageTab(t.id)}
              className={`relative whitespace-nowrap px-2 sm:px-2.5 pt-1.5 pb-2 text-[12px] sm:text-[12.5px] font-semibold tracking-wide transition-colors ${tab === t.id ? 'text-ink' : 'text-muted hover:text-ink'}`}
            >
              {t.label}
              {tab === t.id && <motion.span layoutId="gtab-underline" className="absolute left-1.5 right-1.5 -bottom-[2px] h-[4px] rounded-full bg-accent" />}
            </button>
          ))}
        </nav>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 panel-scroll">
        <AnimatePresence mode="wait">
          <motion.div
            key={quiz ? 'quiz' : `${bike.id}-${tab}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <ErrorBoundary resetKey={`${bike.id}-${tab}-${!!quiz}`}>
              {quiz ? (
                <Quiz quiz={quiz} />
              ) : (
                <>
                  {tab === 'overview' && <Overview bike={bike} />}
                  {tab === 'features' && <Features bike={bike} />}
                  {tab === 'diagram' && <DiagramTab bike={bike} />}
                  {tab === 'compare' && <Compare bike={bike} />}
                </>
              )}
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </div>

      <section className="border-t-2 border-ink/80 px-5 pt-3 pb-4 bg-paper/60 rounded-b-[18px] space-y-3">
        <GarageControls />
      </section>
    </aside>
  )
}

function Toggle({ label, on, onClick, hint }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="ctl-label">{label}</div>
        {hint && <div className="text-[11.5px] text-muted leading-tight">{hint}</div>}
      </div>
      <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'switch--on' : ''}`} onClick={onClick}>
        <motion.span layout className="switch-knob" transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
      </button>
    </div>
  )
}

function GarageControls() {
  const ride = useStore((s) => s.garageRide)
  const rider = useStore((s) => s.showRider)
  const quiz = useStore((s) => s.quiz)
  const st = useStore.getState
  return (
    <>
      <Toggle label="Ride" hint="Roll the bike through its habitat" on={ride} onClick={() => st().toggleRide()} />
      <Toggle label="Show rider" hint="See how each type makes you sit" on={rider} onClick={() => st().toggleRider()} />
      <button className="btn w-full flex items-center justify-center gap-2" onClick={() => st().setQuiz(quiz ? null : { step: 0, answers: [] })}>
        {quiz ? 'Close the quiz' : 'Which bike suits me?'}
      </button>
    </>
  )
}

// ── Overview ────────────────────────────────────────────────────────────────
function Overview({ bike }) {
  const s = bike.specs
  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink/90">{bike.intro}</p>
      <div className="grid grid-cols-2 gap-2">
        <Spec label="Seat height" value={`${s.seat} mm`} />
        <Spec label="Weight" value={`~${s.weight} kg`} />
        <Spec label="Power" value={s.power} />
        <Spec label="Wheelbase" value={`${s.wheelbase} mm`} />
        <div className="col-span-2">
          <Spec label="Engine" value={s.engine} />
        </div>
      </div>
      <div>
        <h3 className="section-h mb-2">Character</h3>
        <ScoreBars a={bike} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ProCon title="Loves" items={bike.good} mark="+" color={C.teal} />
        <ProCon title="Not so good" items={bike.bad} mark="–" color={C.red} />
      </div>
      <div className="tip">
        <span className="tip-n">★</span>
        <div>
          <div className="font-semibold text-[13.5px]">Best for</div>
          <div className="text-[12.5px] text-ink/75 leading-snug mt-0.5">{bike.who}</div>
        </div>
      </div>
      <div className="fact">
        <span className="font-mono text-[10px] tracking-[0.25em] font-bold">DID YOU KNOW</span>
        <p className="mt-1 text-[13px] leading-snug">{bike.fact}</p>
      </div>
    </div>
  )
}

function Spec({ label, value }) {
  return (
    <div className="rounded-xl border-[1.5px] border-ink px-3 py-2 bg-[#FFFDF7]">
      <div className="font-mono text-[9.5px] tracking-[0.2em] text-muted uppercase">{label}</div>
      <div className="font-display font-extrabold text-[14px] leading-tight mt-0.5">{value}</div>
    </div>
  )
}

function ProCon({ title, items, mark, color }) {
  return (
    <div>
      <h3 className="section-h mb-1.5">{title}</h3>
      <ul className="space-y-1">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-[12.5px] leading-snug">
            <span className="font-mono font-bold" style={{ color }}>
              {mark}
            </span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Score bars; with `b`, a second bike is shown underneath as a ghost bar. */
function ScoreBars({ a, b }) {
  return (
    <div className="space-y-1.5">
      {SCORES.map(([k, name]) => (
        <div key={k} className="grid grid-cols-[112px_1fr] items-center gap-2">
          <span className="text-[12px] font-semibold">{name}</span>
          <div className="space-y-[3px]">
            <Bar v={a.scores[k]} color={a.accent} />
            {b && <Bar v={b.scores[k]} color={b.accent} ghost />}
          </div>
        </div>
      ))}
    </div>
  )
}
function Bar({ v, color, ghost }) {
  return (
    <div className={`h-[10px] rounded-full border-[1.5px] ${ghost ? 'border-dashed border-ink/60' : 'border-ink'} bg-paper overflow-hidden`}>
      <motion.div className="h-full" initial={false} animate={{ width: `${(v / 5) * 100}%` }} transition={{ type: 'spring', stiffness: 170, damping: 22 }} style={{ background: color, opacity: ghost ? 0.6 : 1 }} />
    </div>
  )
}

// ── Features (the clickable parts) ──────────────────────────────────────────
function Features({ bike }) {
  const selected = useStore((s) => s.selectedPart)
  const showRider = useStore((s) => s.showRider)
  const explored = useStore((s) => s.explored[`garage:${bike.id}`]) || NONE
  const refs = useRef({})
  useEffect(() => {
    if (selected) refs.current[selected]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])
  return (
    <div>
      <p className="text-[12.5px] text-muted mb-3">
        What makes a {bike.name.toLowerCase()} different. Click a label on the bike, the diagram or this list. {explored.length}/{FEATURES.length} explored.
      </p>
      <ul className="space-y-1.5">
        {FEATURES.map((f) => {
          const on = selected === f.id
          const [summary, detail] = bike.features[f.id]
          return (
            <li key={f.id} ref={(el) => (refs.current[f.id] = el)}>
              <button
                className={`comp ${on ? 'comp--on' : ''}`}
                onClick={() => {
                  if (f.id === 'rider' && !showRider) useStore.getState().toggleRider()
                  useStore.getState().selectPart(on ? null : f.id)
                }}
                onPointerEnter={() => useStore.getState().setHovered(f.id)}
                onPointerLeave={() => useStore.getState().setHovered(null)}
              >
                <span className="comp-swatch" style={{ background: f.id === 'body' ? bike.paint : f.color }} />
                <span className="flex-1 text-left">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-[13.5px]">{f.name}</span>
                    {explored.includes(f.id) && <span className="text-[10px] font-mono font-bold text-teal">✓</span>}
                  </span>
                  <span className="block text-[12.5px] text-ink/70 leading-snug">{summary}</span>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="comp-detail">{detail}</p>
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

// ── Diagram: live side view with geometry ───────────────────────────────────
const S = 84
const OX = 190
const OY = 282

function DiagramTab({ bike }) {
  useSimTick(true)
  const selected = useStore((s) => s.selectedPart)
  const showRider = useStore((s) => s.showRider)
  const p = garage.cur
  const m = (z, y) => [OX + z * S, OY - y * S]
  const rake = (p.rake * Math.PI) / 180
  // steering axis, extended to the ground
  const r0 = { z: p.wb / 2, y: p.rf }
  const forkLen = (p.headY - p.rf) / Math.cos(rake)
  const head = [r0.z - Math.sin(rake) * forkLen, p.headY]
  const groundHit = [head[0] + Math.tan(rake) * head[1], 0]
  const grip = [head[0] - p.barBack, head[1] + p.barUp]
  const hip = [p.seatZ + p.seatLen / 2 - 0.3, p.seatY + 0.06]
  const tri = [grip, hip, [p.pegZ, p.pegY]].map(([z, y]) => m(z, y))
  const part = FEATURES.find((f) => f.id === selected)

  return (
    <div>
      <div className="diagram-frame">
        <svg viewBox="0 0 372 322" className="w-full h-auto block" role="img" aria-label={`${bike.name} side view with dimensions`}>
          {/* ground */}
          <line x1={12} y1={OY} x2={360} y2={OY} stroke={C.ink} strokeWidth={2.2} />
          <g stroke={C.ink} strokeOpacity={0.25} strokeWidth={1.5}>
            {Array.from({ length: 22 }, (_, i) => (
              <line key={i} x1={14 + i * 16} y1={OY + 2} x2={6 + i * 16} y2={OY + 10} />
            ))}
          </g>

          <BikeSvg p={p} S={S} ox={OX} oy={OY} paint={bike.paint} trim={bike.trim} rider={showRider} clickable />

          {/* rake: steering axis vs vertical */}
          <g pointerEvents="none">
            <line {...xy('x1', 'y1', m(...head))} {...xy('x2', 'y2', m(...groundHit))} stroke={C.purple} strokeWidth={1.6} strokeDasharray="5 4" />
            <line {...xy('x1', 'y1', m(groundHit[0], 0))} {...xy('x2', 'y2', m(groundHit[0], 1.4))} stroke={C.purple} strokeWidth={1.2} strokeOpacity={0.6} />
            <path d={arc(m(groundHit[0], 0), 1.2 * S, -Math.PI / 2, -Math.PI / 2 - rake)} fill="none" stroke={C.purple} strokeWidth={2} />
            <text x={m(groundHit[0], 0)[0] - 6} y={m(0, 1.5)[1]} textAnchor="end" className="svg-cap" fill={C.purple}>
              RAKE {Math.round(p.rake)}°
            </text>
          </g>

          {/* rider triangle */}
          {showRider && (
            <g pointerEvents="none">
              <polygon points={tri.map((q) => q.join(',')).join(' ')} fill={bike.accent} fillOpacity={0.12} stroke={C.orange} strokeWidth={2} strokeDasharray="6 4" />
              {tri.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={4} fill={C.orange} stroke={C.ink} strokeWidth={1.5} />
              ))}
            </g>
          )}

          {/* seat height */}
          <g pointerEvents="none">
            <Dim x1={m(p.seatZ - p.seatLen / 2 - 0.25, 0)[0]} y1={OY} x2={m(p.seatZ - p.seatLen / 2 - 0.25, 0)[0]} y2={m(0, p.seatY)[1]} label={`SEAT ${bike.specs.seat} mm`} vertical />
          </g>
          {/* wheelbase */}
          <g pointerEvents="none">
            <Dim x1={m(-p.wb / 2, 0)[0]} y1={OY + 24} x2={m(p.wb / 2, 0)[0]} y2={OY + 24} label={`WHEELBASE ${bike.specs.wheelbase} mm`} />
          </g>
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        <Legend color={C.orange} text="Rider triangle (grip, seat, peg)" />
        <Legend color={C.purple} text="Steering axis & rake" />
      </div>
      <div className="mt-3 text-[12.5px] leading-snug min-h-[3.2em]">
        {part ? (
          <>
            <span className="font-semibold">{part.name}:</span> {bike.features[part.id][0]}.
          </>
        ) : (
          <span className="text-muted">
            The live side view morphs with the 3D bike. A <b>steeper rake</b> steers quicker; a <b>longer wheelbase</b> is calmer. The <b>rider triangle</b> shows posture: a tight
            triangle means a sporty crouch, a stretched one means a relaxed sit.
          </span>
        )}
      </div>
    </div>
  )
}

const xy = (kx, ky, [x, y]) => ({ [kx]: x, [ky]: y })
function arc([cx, cy], r, a0, a1) {
  // angles measured like screen math (y down); a = -π/2 points straight up
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)]
  const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)]
  return `M${p0[0]},${p0[1]} A${r},${r} 0 0 0 ${p1[0]},${p1[1]}`
}

function Dim({ x1, y1, x2, y2, label, vertical }) {
  const t = 5
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth={1.4} />
      {vertical ? (
        <>
          <line x1={x1 - t} y1={y1} x2={x1 + t} y2={y1} stroke={C.ink} strokeWidth={1.4} />
          <line x1={x2 - t} y1={y2} x2={x2 + t} y2={y2} stroke={C.ink} strokeWidth={1.4} />
          <g transform={`translate(${x1 - 8} ${(y1 + y2) / 2}) rotate(-90)`}>
            <rect x={-46} y={-9} width={92} height={13} rx={4} fill="#FFFDF7" />
            <text textAnchor="middle" y={1} className="svg-cap" fill={C.ink}>
              {label}
            </text>
          </g>
        </>
      ) : (
        <>
          <line x1={x1} y1={y1 - t} x2={x1} y2={y1 + t} stroke={C.ink} strokeWidth={1.4} />
          <line x1={x2} y1={y2 - t} x2={x2} y2={y2 + t} stroke={C.ink} strokeWidth={1.4} />
          <rect x={(x1 + x2) / 2 - 62} y={y1 - 7} width={124} height={13} rx={4} fill="#FFFDF7" />
          <text x={(x1 + x2) / 2} y={y1 + 3} textAnchor="middle" className="svg-cap" fill={C.ink}>
            {label}
          </text>
        </>
      )}
    </g>
  )
}

function Legend({ color, text }) {
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] font-medium">
      <span className="w-5 h-[4px] rounded-full" style={{ background: `repeating-linear-gradient(90deg, ${color} 0 6px, transparent 6px 9px)` }} />
      {text}
    </span>
  )
}

// ── Compare ─────────────────────────────────────────────────────────────────
function Compare({ bike }) {
  const otherId = useStore((s) => s.compareId)
  const other = getBike(otherId === bike.id ? BIKES.find((b) => b.id !== bike.id).id : otherId)
  const CS = 66
  const rows = [
    ['Seat height', `${bike.specs.seat} mm`, `${other.specs.seat} mm`],
    ['Weight', `~${bike.specs.weight} kg`, `~${other.specs.weight} kg`],
    ['Power', bike.specs.power, other.specs.power],
    ['Wheelbase', `${bike.specs.wheelbase} mm`, `${other.specs.wheelbase} mm`],
    ['Rake', `${bike.shape.rake}°`, `${other.shape.rake}°`],
  ]
  return (
    <div className="space-y-4">
      <div>
        <h3 className="section-h mb-2">Compare with</h3>
        <div className="flex flex-wrap gap-1.5">
          {BIKES.filter((b) => b.id !== bike.id).map((b) => (
            <button
              key={b.id}
              onClick={() => useStore.getState().setCompare(b.id)}
              className={`px-2.5 py-1 rounded-full border-[1.5px] text-[12px] font-bold transition-colors ${b.id === other.id ? 'border-ink' : 'border-ink/25 hover:border-ink/60'}`}
              style={{ background: b.id === other.id ? b.accent : '#FFFDF7' }}
              aria-pressed={b.id === other.id}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <div className="diagram-frame">
        <svg viewBox="0 0 372 232" className="w-full h-auto block" role="img" aria-label={`${bike.name} outline over ${other.name}`}>
          <line x1={12} y1={218} x2={360} y2={218} stroke={C.ink} strokeWidth={2.2} />
          <BikeSvg p={bike.shape} S={CS} ox={192} oy={218} paint={bike.paint} trim={bike.trim} />
          <BikeSvg p={other.shape} S={CS} ox={192} oy={218} mode="ghost" ghost={C.ink} sw={2} />
          <g transform="translate(14 14)">
            <rect width={12} height={12} rx={3} fill={bike.accent} stroke={C.ink} strokeWidth={1.5} />
            <text x={18} y={10} className="svg-cap" fill={C.ink}>
              {bike.name.toUpperCase()}
            </text>
            <rect y={18} width={12} height={12} rx={3} fill="none" stroke={C.ink} strokeWidth={1.5} strokeDasharray="3 2" />
            <text x={18} y={28} className="svg-cap" fill={C.ink}>
              {other.name.toUpperCase()}
            </text>
          </g>
        </svg>
      </div>
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="font-mono text-[9.5px] tracking-[0.18em] text-muted uppercase">
            <th className="text-left font-bold pb-1"></th>
            <th className="text-left font-bold pb-1">{bike.name}</th>
            <th className="text-left font-bold pb-1">{other.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b]) => (
            <tr key={k} className="border-t border-ink/10">
              <td className="py-1 font-semibold">{k}</td>
              <td className="py-1">{a}</td>
              <td className="py-1 text-ink/70">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <h3 className="section-h mb-2">Character</h3>
        <ScoreBars a={bike} b={other} />
        <p className="mt-2 text-[11.5px] text-muted">Solid bar: {bike.name}. Dashed bar: {other.name}.</p>
      </div>
    </div>
  )
}

// ── Quiz ────────────────────────────────────────────────────────────────────
function Quiz({ quiz }) {
  const st = useStore.getState
  const done = quiz.step >= QUIZ.length
  if (done) {
    const bike = getBike(quiz.result)
    return (
      <div className="space-y-4">
        <div className="section-h">Your match</div>
        <div className="flex items-center gap-3">
          <span className="lesson-thumb" style={{ background: `${bike.accent}33` }}>
            <BikeThumb bike={bike} />
          </span>
          <div>
            <div className="font-display font-black text-[22px] uppercase tracking-[0.05em] leading-none">{bike.name}</div>
            <div className="text-[12.5px] text-muted mt-1">{bike.tagline}</div>
          </div>
        </div>
        <p className="text-[13.5px] leading-relaxed">{bike.intro}</p>
        <div className="tip">
          <span className="tip-n">★</span>
          <div className="text-[12.5px] leading-snug">
            <b>Why:</b> {bike.who}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn flex-1" onClick={() => st().setQuiz({ step: 0, answers: [] })}>
            Retake
          </button>
          <button
            className="btn flex-1"
            onClick={() => {
              st().setQuiz(null)
              st().setGarageTab('overview')
            }}
          >
            Explore it
          </button>
        </div>
      </div>
    )
  }
  const q = QUIZ[quiz.step]
  const answer = (i) => {
    const answers = [...quiz.answers, i]
    if (quiz.step + 1 >= QUIZ.length) {
      const result = quizResult(answers)
      st().setBike(result)
      st().setQuiz({ step: QUIZ.length, answers, result })
    } else st().setQuiz({ step: quiz.step + 1, answers })
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="section-h">Which bike suits me?</span>
        <span className="font-mono text-[11px] font-bold">
          {quiz.step + 1}/{QUIZ.length}
        </span>
      </div>
      <div className="flex gap-[3px]">
        {QUIZ.map((_, i) => (
          <span key={i} className={`h-[7px] flex-1 rounded-full border border-ink/70 ${i <= quiz.step ? 'bg-accent' : 'bg-paper'}`} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={quiz.step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.16 }} className="space-y-2">
          <h3 className="font-display font-extrabold text-[17px] leading-snug">{q.q}</h3>
          {q.a.map(([label], i) => (
            <button key={label} className="comp quiz-opt" onClick={() => answer(i)}>
              <span className="step-n">{String.fromCharCode(65 + i)}</span>
              <span className="font-semibold text-[13.5px] text-left self-center">{label}</span>
            </button>
          ))}
        </motion.div>
      </AnimatePresence>
      {quiz.step > 0 && (
        <button className="text-[12px] font-semibold text-muted hover:text-ink" onClick={() => st().setQuiz({ step: quiz.step - 1, answers: quiz.answers.slice(0, -1) })}>
          ← Back
        </button>
      )}
    </div>
  )
}
