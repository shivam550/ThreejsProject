import { sims } from '../sim'
import { ENGINE, STROKES, STROKE_COLORS, pistonPinY, camAngle } from '../sim/engine'
import { fmt } from '../sim/util'
import { C, FLOW } from '../theme'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

// Side section through the cylinder: horizontal = engine z, vertical = engine y.
const X = (z) => 112 + z * 44
const Y = (y) => 296 - y * 42
const TILT = (20 * Math.PI) / 180
const D2R = Math.PI / 180

function lobePath(cx, cy, ang) {
  const half = (ENGINE.intake.dur / 4) * D2R
  const pts = []
  for (let i = 0; i < 48; i++) {
    const phi = (i / 48) * Math.PI * 2 - Math.PI
    let r = 0.18
    if (Math.abs(phi) < half) r += ENGINE.MAX_LIFT * Math.cos((Math.PI / 2) * (phi / half))
    const a = ang + phi
    pts.push(`${(cx + r * 44 * Math.cos(a)).toFixed(1)},${(cy - r * 42 * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
}

function Valve({ side, lift, theta }) {
  const isIn = side === 'in'
  const sz = isIn ? -0.3 : 0.3
  const ux = isIn ? -Math.sin(TILT) : Math.sin(TILT) // valve "up" axis in (z, y)
  const uy = Math.cos(TILT)
  const hz = sz - ux * lift
  const hy = ENGINE.HEAD_Y - uy * lift
  const px = uy * 0.24
  const py = -ux * 0.24
  const camZ = sz + ux * 1.73
  const camY = ENGINE.HEAD_Y + uy * 1.73
  const rho = camAngle(theta, isIn ? ENGINE.intake : ENGINE.exhaust)
  const beta = isIn ? -TILT : TILT
  // nose direction in (y, z): (sin(ρ+β), −cos(ρ+β)) → angle in the diagram's (z, y) plane
  const ny = Math.sin(rho + beta)
  const nz = -Math.cos(rho + beta)
  const noseAng = Math.atan2(ny, nz)
  return (
    <>
      <DPart id={isIn ? 'intake' : 'exhaust'}>
        <line x1={X(hz)} y1={Y(hy)} x2={X(hz + ux * 1.38)} y2={Y(hy + uy * 1.38)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <path
          d={`M${X(hz - px)},${Y(hy - py)} L${X(hz + px)},${Y(hy + py)} L${X(hz + ux * 0.14 + px * 0.3)},${Y(hy + uy * 0.14 + py * 0.3)} L${X(hz + ux * 0.14 - px * 0.3)},${Y(hy + uy * 0.14 - py * 0.3)}Z`}
          fill={isIn ? C.sky : C.copper}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      </DPart>
      <DPart id="camshaft">
        <path d={lobePath(X(camZ), Y(camY), noseAng)} fill={C.purple} stroke={INK} strokeWidth={SW} />
        <circle cx={X(camZ)} cy={Y(camY)} r={3} fill={INK} />
      </DPart>
    </>
  )
}

function CycleDial({ cx, cy, r, phase, stroke }) {
  const seg = (i) => {
    const a0 = (i * 90 - 90) * D2R
    const a1 = ((i + 1) * 90 - 90) * D2R
    return `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 0 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}Z`
  }
  const pa = ((phase / 720) * 360 - 90) * D2R
  return (
    <g>
      {STROKES.map((s, i) => (
        <path key={s} d={seg(i)} fill={STROKE_COLORS[i]} opacity={i === stroke ? 1 : 0.35} stroke={INK} strokeWidth={SW} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.46} fill="#FBF7EE" stroke={INK} strokeWidth={SW} />
      {STROKES.map((s, i) => {
        const a = (i * 90 - 45) * D2R
        return (
          <text key={s} x={cx + r * 0.73 * Math.cos(a)} y={cy + r * 0.73 * Math.sin(a) + 4} textAnchor="middle" className="svg-cap" fill={INK}>
            {s[0]}
          </text>
        )
      })}
      <line x1={cx} y1={cy} x2={cx + (r + 6) * Math.cos(pa)} y2={cy + (r + 6) * Math.sin(pa)} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} fill={INK} />
      <text x={cx} y={cy + r + 22} textAnchor="middle" className="svg-cap">
        720° = 2 CRANK TURNS
      </text>
    </g>
  )
}

export default function EngineDiagram() {
  const s = sims.engine
  const th = s.angle
  const pinY = ENGINE.CRANK_Y + ENGINE.R * Math.cos(th)
  const pinZ = ENGINE.R * Math.sin(th)
  const py = pistonPinY(th)
  const crown = py + ENGINE.CROWN

  return (
    <svg viewBox="0 0 360 312" className="w-full h-auto select-none">
      {/* intake & exhaust ports (behind) */}
      <DPart id="intake">
        <path d={`M${X(-2.4)},${Y(4.9)} L${X(-1.3)},${Y(4.84)} Q${X(-0.6)},${Y(4.7)} ${X(-0.4)},${Y(4.24)}`} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" />
        <path d={`M${X(-2.4)},${Y(4.9)} L${X(-1.3)},${Y(4.84)} Q${X(-0.6)},${Y(4.7)} ${X(-0.4)},${Y(4.24)}`} fill="none" stroke={C.steelDark} strokeWidth={15} strokeLinecap="round" />
        <rect x={X(-2.45)} y={Y(5.25)} width={30} height={30} rx={5} fill={C.steel} stroke={INK} strokeWidth={SW} />
      </DPart>
      <DPart id="exhaust">
        <path d={`M${X(0.4)},${Y(4.24)} Q${X(0.6)},${Y(4.7)} ${X(1.3)},${Y(4.65)} L${X(2.25)},${Y(4.4)}`} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" />
        <path d={`M${X(0.4)},${Y(4.24)} Q${X(0.6)},${Y(4.7)} ${X(1.3)},${Y(4.65)} L${X(2.25)},${Y(4.4)}`} fill="none" stroke={C.copper} strokeWidth={15} strokeLinecap="round" />
      </DPart>

      {/* sump */}
      <DPart id="sump">
        <rect x={X(-1.35)} y={Y(0.45)} width={2.7 * 44} height={0.45 * 42} rx={6} fill={C.steelDark} stroke={INK} strokeWidth={SW} />
        <rect x={X(-1.15)} y={Y(0.45)} width={2.3 * 44} height={6} fill={FLOW.oil} />
      </DPart>

      {/* gas */}
      <rect x={X(-0.6)} y={Y(ENGINE.HEAD_Y)} width={1.2 * 44} height={(ENGINE.HEAD_Y - crown) * 42} fill={STROKE_COLORS[s.stroke]} opacity={0.45 + s.burn * 0.4} />

      {/* cylinder walls + head */}
      <DPart id="cylinder">
        {[-1, 1].map((k) => (
          <g key={k}>
            <rect x={k < 0 ? X(-0.8) : X(0.62)} y={Y(4.2)} width={0.18 * 44} height={2.1 * 42} fill={C.steel} stroke={INK} strokeWidth={SW} />
            {[2.3, 2.62, 2.94, 3.26, 3.58, 3.9].map((y) => (
              <rect key={y} x={k < 0 ? X(-1.12) : X(0.8)} y={Y(y + 0.07)} width={0.32 * 44} height={3} fill={C.steel} stroke={INK} strokeWidth={1.2} />
            ))}
          </g>
        ))}
        <path
          d={`M${X(-1.05)},${Y(4.2)} L${X(-0.62)},${Y(4.2)} L${X(-0.5)},${Y(4.5)} L${X(0.5)},${Y(4.5)} L${X(0.62)},${Y(4.2)} L${X(1.05)},${Y(4.2)} L${X(1.05)},${Y(4.95)} L${X(-1.05)},${Y(4.95)}Z`}
          fill={C.steelDark}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      </DPart>

      {/* crank */}
      <DPart id="crankshaft">
        <circle cx={X(0)} cy={Y(ENGINE.CRANK_Y)} r={0.72 * 42} fill={C.steelDark} stroke={INK} strokeWidth={SW} />
        <circle cx={X(0)} cy={Y(ENGINE.CRANK_Y)} r={6} fill={C.steel} stroke={INK} strokeWidth={SW} />
      </DPart>

      {/* rod */}
      <DPart id="conrod">
        <line x1={X(pinZ)} y1={Y(pinY)} x2={X(0)} y2={Y(py)} stroke={INK} strokeWidth={13} strokeLinecap="round" />
        <line x1={X(pinZ)} y1={Y(pinY)} x2={X(0)} y2={Y(py)} stroke={C.mustard} strokeWidth={8} strokeLinecap="round" />
        <circle cx={X(pinZ)} cy={Y(pinY)} r={5} fill={C.steel} stroke={INK} strokeWidth={1.6} />
      </DPart>

      {/* piston */}
      <DPart id="piston">
        <rect x={X(-0.6)} y={Y(crown)} width={1.2 * 44} height={0.62 * 42} rx={3} fill={C.red} stroke={INK} strokeWidth={SW} />
        {[0.3, 0.22, 0.14].map((o) => (
          <line key={o} x1={X(-0.6)} x2={X(0.6)} y1={Y(py + o)} y2={Y(py + o)} stroke={INK} strokeWidth={1.4} />
        ))}
        <circle cx={X(0)} cy={Y(py)} r={4.5} fill={C.steel} stroke={INK} strokeWidth={1.6} />
      </DPart>

      <Valve side="in" lift={s.inLift} theta={th} />
      <Valve side="ex" lift={s.exLift} theta={th} />

      {/* spark plug */}
      <DPart id="spark">
        <rect x={X(-0.09)} y={Y(5.75)} width={0.18 * 44} height={1.55 * 42} rx={3} fill={C.white} stroke={INK} strokeWidth={SW} />
        <rect x={X(-0.13)} y={Y(5.75)} width={0.26 * 44} height={14} rx={3} fill={C.red} stroke={INK} strokeWidth={SW} />
        {s.spark > 0 && (
          <path
            d={`M${X(0)},${Y(4.2)} l-8,6 l5,1 l-6,9 l12,-10 l-5,-1 l6,-5z`}
            fill="#FFE66B"
            stroke={INK}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        )}
      </DPart>

      {/* flows */}
      <SvgFlow
        d={`M${X(-2.4)},${Y(4.9)} L${X(-1.3)},${Y(4.84)} Q${X(-0.6)},${Y(4.7)} ${X(-0.4)},${Y(4.24)} L${X(-0.1)},${Y(3.8)}`}
        color={FLOW.fuel}
        offset={s.off.fuel}
        on={s.inLift > 0.004}
      />
      <SvgFlow
        d={`M${X(0.1)},${Y(3.8)} L${X(0.4)},${Y(4.24)} Q${X(0.6)},${Y(4.7)} ${X(1.3)},${Y(4.65)} L${X(2.3)},${Y(4.4)}`}
        color={FLOW.exhaust}
        offset={s.off.exhaust}
        on={s.exLift > 0.004}
      />
      <SvgFlow d={`M${X(0)},${Y(4.1)} L${X(0)},${Y(1.9)}`} color={FLOW.force} offset={s.off.force} on={s.burn > 0} width={4} />
      <SvgFlow d={`M${X(0.9)},${Y(0.3)} L${X(-0.9)},${Y(0.3)} L${X(-0.95)},${Y(1.2)} L${X(-0.3)},${Y(1.2)}`} color={FLOW.oil} offset={s.off.oil} width={2.5} />

      <text x={X(-2.45)} y={Y(5.45)} className="svg-cap">
        AIR + FUEL
      </text>
      <text x={X(1.4)} y={Y(4.95)} className="svg-cap">
        EXHAUST
      </text>

      {/* right column: cycle dial + readouts */}
      <CycleDial cx={294} cy={74} r={48} phase={s.phase} stroke={s.stroke} />
      <Readout x={240} y={172} w={112} label="STROKE" value={STROKES[s.stroke]} tone={s.stroke === 2 ? 'hot' : ''} />
      <Readout x={240} y={212} w={112} label="ENGINE" value={`${fmt(Math.round(s.rpm / 10) * 10)} rpm`} />
      <g transform="translate(240 252)">
        <rect width={112} height={46} rx={8} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
        <text x={10} y={14} className="svg-cap">
          VALVE LIFT
        </text>
        {[
          ['IN', s.inLift, C.sky],
          ['EX', s.exLift, C.copper],
        ].map(([n, v, col], i) => (
          <g key={n} transform={`translate(10 ${21 + i * 12})`}>
            <text y={7} className="svg-cap">
              {n}
            </text>
            <rect x={20} y={0} width={72} height={8} rx={4} fill="#EFE6D3" stroke={INK} strokeWidth={1.2} />
            <rect x={20} y={0} width={(72 * v) / ENGINE.MAX_LIFT} height={8} rx={4} fill={col} />
          </g>
        ))}
      </g>
    </svg>
  )
}
