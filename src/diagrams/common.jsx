import { useStore } from '../store'

/** Clickable diagram group, highlighted in sync with the 3D part of the same id. */
export function DPart({ id, children, label }) {
  const sel = useStore((s) => s.selectedPart === id)
  const hov = useStore((s) => s.hoveredPart === id)
  return (
    <g
      className={`dpart ${sel ? 'is-sel' : ''} ${hov ? 'is-hov' : ''}`}
      onClick={() => useStore.getState().selectPart(id)}
      onPointerEnter={() => useStore.getState().setHovered(id)}
      onPointerLeave={() => useStore.getState().setHovered(null)}
      role="button"
      aria-label={label || id}
    >
      {children}
    </g>
  )
}

/** Dashed SVG flow path whose dash offset is driven by the simulation. */
export function SvgFlow({ d, color, offset, on = true, width = 3, dash = '7 6' }) {
  if (!on) return null
  return (
    <g pointerEvents="none">
      <path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={width + 4} strokeLinecap="round" strokeLinejoin="round" />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dash}
        strokeDashoffset={-offset * 26}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

export const INK = '#2B2522'
export const SW = 2.2

export function Readout({ x, y, label, value, tone, w = 100 }) {
  const fill = tone === 'hot' ? '#E5533D' : tone === 'warn' ? '#F2B632' : tone === 'cool' ? '#2A9D8F' : INK
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={34} rx={8} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
      <text x={10} y={13} className="svg-cap">
        {label}
      </text>
      <text x={10} y={27} className="svg-val" fill={fill}>
        {value}
      </text>
    </g>
  )
}
