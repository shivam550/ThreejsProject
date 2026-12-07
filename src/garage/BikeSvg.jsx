import { C } from '../theme'
import { computeBike } from './shape'
import { DPart } from '../diagrams/common'

const INK = C.ink
const cl = (x) => Math.min(1, Math.max(0, x))
const deg = (r) => (r * 180) / Math.PI

function Grp({ id, on, children }) {
  return on ? <DPart id={id}>{children}</DPart> : <g>{children}</g>
}

/**
 * Side-view drawing of a bike from its shape parameters.
 * mode: 'solid' (full colour), 'ghost' (dashed outline only).
 * `wrap(id, el)` lets the diagram make groups clickable.
 */
export function BikeSvg({ p, S, ox, oy, paint = C.red, trim = C.charcoal, rider = true, mode = 'solid', ghost = C.ink, sw = 2, clickable = false }) {
  const r = computeBike(p)
  const m = (pt) => [ox + pt[0] * S, oy - pt[1] * S]
  const solid = mode === 'solid'
  const st = solid ? { stroke: INK, strokeWidth: sw, strokeLinejoin: 'round', strokeLinecap: 'round' } : { stroke: ghost, strokeWidth: sw, strokeDasharray: '5 4', strokeLinejoin: 'round', strokeLinecap: 'round' }
  const f = (c) => (solid ? c : 'none')
  const G = ({ id, children }) => <Grp id={id} on={clickable}>{children}</Grp>

  const line = (a, b, w, color, extra = {}) => {
    const [x1, y1] = m(a)
    const [x2, y2] = m(b)
    return (
      <>
        {solid && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={w + sw * 1.6} strokeLinecap="round" />}
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={solid ? color : ghost} strokeWidth={solid ? w : sw} strokeLinecap="round" strokeDasharray={solid ? undefined : '5 4'} {...extra} />
      </>
    )
  }
  /** Rectangle centred on pt, size in world units, rotated by angle (radians, + = front up). */
  const rect = (pt, w, h, ang, color, rx = 0.08, opacity = 1) => {
    if (w < 0.01 || h < 0.01 || opacity < 0.05) return null
    const [cx, cy] = m(pt)
    return (
      <rect
        x={cx - (w * S) / 2}
        y={cy - (h * S) / 2}
        width={w * S}
        height={h * S}
        rx={rx * S}
        transform={`rotate(${-deg(ang)} ${cx} ${cy})`}
        fill={f(color)}
        opacity={opacity}
        {...st}
      />
    )
  }
  const circ = (pt, rad, color, extra = {}) => {
    const [cx, cy] = m(pt)
    return <circle cx={cx} cy={cy} r={rad * S} fill={f(color)} {...st} {...extra} />
  }

  const eng = r.engine
  const ew = p.eFour + p.eTwin + p.eVtwin + p.eSingle + p.eElec
  const exOn = p.exhaust * (1 - p.eScoot) > 0.5
  const fair = cl(p.fairing)
  const step = cl(p.step)

  return (
    <g>
      {/* wheels */}
      <G id="wheels">
        {[[r.rear, p.rr], [r.front, p.rf]].map(([a, R], i) => (
          <g key={i}>
            {circ(a, R, C.rubber)}
            {circ(a, R * 0.66, C.cream)}
            {circ(a, R * 0.16, C.steel)}
          </g>
        ))}
      </G>

      {/* suspension: fork + swingarm + shock */}
      <G id="seat">
        {line(r.headTop, r.front, Math.max(2, 0.1 * S), C.steel)}
        {line(r.pivot, r.rear, Math.max(2, 0.09 * S), C.steelDark)}
        {line([r.pivot[0] + (r.rear[0] - r.pivot[0]) * 0.62, r.pivot[1] + (r.rear[1] - r.pivot[1]) * 0.62], [p.seatZ - 0.2, p.seatY - 0.16], Math.max(2, 0.09 * S), C.mustard)}
      </G>

      {/* frame */}
      {line(r.headTop, [r.pivot[0], r.pivot[1] + 0.3], Math.max(2, 0.12 * S), C.charcoal)}

      {/* engine + exhaust */}
      <G id="engine">
        {ew > 0.5 && rect([eng[0], eng[1]], 0.72, 0.66, 0, p.eElec > 0.5 ? C.charcoal : C.steel, 0.1)}
        {p.eVtwin > 0.5 && (
          <>
            {rect([eng[0] + 0.18, eng[1] + 0.3], 0.26, 0.46, -0.55, C.steel, 0.05)}
            {rect([eng[0] - 0.18, eng[1] + 0.3], 0.26, 0.46, 0.55, C.steel, 0.05)}
          </>
        )}
        {(p.eFour > 0.5 || p.eTwin > 0.5 || p.eSingle > 0.5) && rect([eng[0] + 0.08, eng[1] + 0.32], p.eSingle > 0.5 ? 0.3 : 0.42, 0.34, -0.3, C.steel, 0.05)}
        {p.eElec > 0.5 && rect([eng[0] + 0.05, eng[1] + 0.12], 0.5, 0.07, 0, C.mint, 0.02)}
        {p.eScoot > 0.5 && rect([r.rear[0] + 0.5, p.rr + 0.04], 0.95, 0.32, 0, C.steel, 0.08)}
        {exOn && (
          <>
            <polyline points={[r.ex0, r.ex1, r.ex2].map((q) => m(q).join(',')).join(' ')} fill="none" {...st} strokeWidth={Math.max(2, 0.08 * S)} stroke={solid ? C.steelDark : ghost} />
            {line(r.ex2, r.ex3, Math.max(3, 0.18 * S), C.steel)}
          </>
        )}
        {p.eScoot > 0.5 && line([r.rear[0] + 0.1, p.exY + 0.05], r.ex3, Math.max(3, 0.18 * S), C.steel)}
      </G>

      {/* bodywork */}
      <G id="body">
        {step > 0.5 && (
          <>
            {rect([p.seatZ - 0.1, p.seatY - 0.36], p.seatLen + 0.25, 0.5, 0, paint, 0.2)}
            {rect([0.1, 0.48], 0.95, 0.1, 0, trim, 0.03)}
            {rect([r.headTop[0] - 0.1, (r.headTop[1] + 0.45) / 2 + 0.02], 0.18, r.headTop[1] - 0.45, -r.rake * 0.8, paint, 0.08)}
          </>
        )}
        {rect(r.tail, p.tailLen, 0.2, -r.tailAng, paint, 0.08)}
        {rect([p.seatZ + 0.05, (p.seatY + r.pivot[1]) / 2 + 0.05], 0.5, Math.max(0.05, p.seatY - r.pivot[1] - 0.2), 0, trim, 0.06, 1 - step)}
        {rect(r.tank, p.tankLen, p.tankH, r.tankTilt, paint, 0.16)}
        {fair > 0.1 && rect([r.headTop[0] + 0.06, r.headTop[1] - 0.36], 0.78 * fair, 0.8 * fair, r.rake * 0.9, paint, 0.16)}
        {p.fairing > 0.75 && rect([eng[0] + 0.12, eng[1] - 0.06], 1.05, 0.6, 0, paint, 0.14)}
        {p.screen > 0.1 &&
          line(
            [r.headTop[0] + 0.2, r.headTop[1] + 0.02],
            [r.headTop[0] + 0.2 - Math.sin(0.5) * (0.18 + 0.62 * p.screen), r.headTop[1] + 0.02 + Math.cos(0.5) * (0.18 + 0.62 * p.screen)],
            Math.max(2, 0.06 * S),
            C.sky,
          )}
        {p.lamp - p.fairing > 0.4 && circ([r.headTop[0] + 0.22, r.headTop[1] - 0.16], 0.15, C.mustard)}
        {p.highFender > 0.5
          ? rect([r.headBot[0] + 0.3, r.headBot[1] - 0.12], 0.95, 0.07, 0.22, trim, 0.03)
          : rect([r.front[0] + 0.05, r.front[1] + p.rf * 0.92 + 0.04], 0.75, 0.07, 0.1, trim, 0.03)}
        {p.luggage > 0.5 && rect([r.seatRear - 0.1, p.seatY - 0.42], 0.75, 0.55, 0, trim, 0.06)}
        {p.topbox > 0.5 && rect([r.tailEnd[0] + 0.25, r.tailEnd[1] + 0.26], 0.5, 0.42, 0, trim, 0.08)}
      </G>

      {/* handlebars */}
      <G id="bars">{line(r.headTop, r.grip, Math.max(2, 0.08 * S), C.steel)}</G>

      {/* seat */}
      <G id="seat">{rect([p.seatZ, p.seatY - 0.08], p.seatLen, 0.17, 0, C.charcoal, 0.07)}</G>

      {/* rider */}
      {rider && (
        <G id="rider">
          {line(r.hip, r.knee, Math.max(3, 0.18 * S), C.charcoal)}
          {line(r.knee, r.peg, Math.max(3, 0.15 * S), C.charcoal)}
          {line(r.hip, r.shoulder, Math.max(4, 0.42 * S), C.blue)}
          {line(r.shoulder, r.elbow, Math.max(2, 0.13 * S), C.blue)}
          {line(r.elbow, r.grip, Math.max(2, 0.12 * S), C.blue)}
          {circ(r.helmet, 0.25, paint)}
        </G>
      )}
    </g>
  )
}

/** Tiny thumbnail of a bike type for the picker cards. */
export function BikeThumb({ bike }) {
  return (
    <svg viewBox="0 0 64 64">
      <path d="M4 52 H60" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <BikeSvg p={bike.shape} S={12.2} ox={33} oy={52} paint={bike.paint} trim={bike.trim} sw={1.3} />
    </svg>
  )
}
