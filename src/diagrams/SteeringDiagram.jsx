import { sims } from '../sim'
import { C } from '../theme'
import { DPart, INK, SW, Readout } from './common'
import { getLesson } from '../lessons'
import { useStore } from '../store'

export default function SteeringDiagram() {
  const s = sims.steering
  const lean = (s.lean * 180) / Math.PI
  const steerDeg = (s.steer * 180) / Math.PI
  const step = getLesson('steering').activeStep(s)
  const speed = useStore((st) => st.controls.steering.speed)

  // top view path
  const pts = []
  let h = 0
  let x = 0
  let y = 0
  for (let i = 0; i < 30; i++) {
    pts.push(`${(250 + x).toFixed(1)},${(150 - y).toFixed(1)}`)
    h += s.yawRate * 0.08
    x += Math.sin(h) * 4.5
    y += Math.cos(h) * 4.5
  }

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* rear view: lean */}
      <text x={14} y={18} className="svg-cap">
        FROM BEHIND
      </text>
      <line x1={14} x2={160} y1={170} y2={170} stroke={INK} strokeWidth={2.4} />
      <line x1={87} x2={87} y1={40} y2={170} stroke={INK} strokeOpacity={0.15} strokeDasharray="4 4" />
      <g transform={`rotate(${lean} 87 170)`}>
        <DPart id="tyre">
          <rect x={77} y={120} width={20} height={50} rx={10} fill={C.rubber} stroke={INK} strokeWidth={SW} />
        </DPart>
        <DPart id="frame">
          <rect x={70} y={90} width={34} height={36} rx={8} fill={C.red} stroke={INK} strokeWidth={SW} />
        </DPart>
        <DPart id="rider">
          <rect x={74} y={58} width={26} height={36} rx={10} fill={C.blue} stroke={INK} strokeWidth={SW} />
          <circle cx={87} cy={50} r={12} fill={C.white} stroke={INK} strokeWidth={SW} />
        </DPart>
        <DPart id="bars">
          <line x1={58} x2={116} y1={92} y2={92} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </DPart>
      </g>
      <text x={87} y={190} textAnchor="middle" className="svg-val" fill={INK}>
        {Math.abs(lean) < 1 ? 'UPRIGHT' : `${Math.round(Math.abs(lean))}° ${lean > 0 ? 'RIGHT' : 'LEFT'}`}
      </text>

      {/* top view: steer + path */}
      <text x={190} y={18} className="svg-cap">
        FROM ABOVE (STEER ×4)
      </text>
      <polyline points={pts.join(' ')} fill="none" stroke={C.orange} strokeWidth={3} strokeDasharray="6 4" />
      <g>
        <DPart id="frame">
          <rect x={243} y={150} width={14} height={40} rx={5} fill={C.red} stroke={INK} strokeWidth={SW} />
        </DPart>
        <DPart id="front">
          <g transform={`rotate(${steerDeg * 4} 250 150)`}>
            <rect x={246} y={128} width={8} height={28} rx={4} fill={C.rubber} stroke={INK} strokeWidth={SW} />
            <line x1={232} x2={268} y1={150} y2={150} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            {Math.abs(s.push) > 0.05 && (
              <path
                d={s.push > 0 ? 'M268,166 l0,-14 l-5,6 m5,-6 l5,6' : 'M232,166 l0,-14 l-5,6 m5,-6 l5,6'}
                stroke={C.purple}
                strokeWidth={2.6}
                fill="none"
                strokeLinecap="round"
              />
            )}
          </g>
        </DPart>
        <DPart id="fork">
          <circle cx={250} cy={150} r={4} fill={C.mustard} stroke={INK} strokeWidth={1.4} />
        </DPart>
      </g>

      {/* sequence */}
      {['PUSH', 'WHEEL OUT', 'LEAN IN', 'TURN'].map((t, i) => (
        <g key={t} transform={`translate(${14 + i * 86} 208)`}>
          <rect width={78} height={26} rx={8} fill={i === step ? C.purple : '#FBF7EE'} stroke={INK} strokeWidth={1.8} />
          <text x={39} y={17} textAnchor="middle" className="svg-cap" fill={i === step ? '#FFF8EC' : INK}>
            {i + 1} {t}
          </text>
        </g>
      ))}
      <Readout x={8} y={252} w={108} label="SPEED" value={`${speed} km/h`} />
      <Readout x={126} y={252} w={108} label="TURNING" value={Math.abs(s.yawRate) < 0.03 ? 'STRAIGHT' : s.yawRate > 0 ? 'RIGHT' : 'LEFT'} tone={Math.abs(s.yawRate) < 0.03 ? '' : 'warn'} />
      <Readout x={244} y={252} w={108} label="MODE" value={s.blend > 0.5 ? 'COUNTER' : 'DIRECT'} tone={s.blend > 0.5 ? 'cool' : ''} />
    </svg>
  )
}
