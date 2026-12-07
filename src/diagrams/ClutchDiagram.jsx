import { sims } from '../sim'
import { plateLayout, clutchState } from '../sim/clutch'
import { fmt } from '../sim/util'
import { C, FLOW } from '../theme'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const AXY = 190 // axis line in the diagram (top half section)
const R = (r) => AXY - r * 64

export default function ClutchDiagram() {
  const s = sims.clutch
  const kx = 78 - 28 * s.explode
  const X = (x) => 214 + x * kx
  const { plates, pressureX: xp, boltX } = plateLayout(s)

  const band = (x0, x1, r0, r1, fill, extra = {}) => (
    <rect x={X(x0)} y={R(r1)} width={Math.max(1, X(x1) - X(x0))} height={(r1 - r0) * 64} fill={fill} stroke={INK} strokeWidth={SW} rx={2} {...extra} />
  )

  // coil spring as a zig-zag
  const sx0 = X(xp + 0.07)
  const sx1 = X(boltX - 0.035)
  const zig = Array.from({ length: 11 }, (_, i) => {
    const x = sx0 + ((sx1 - sx0) * i) / 10
    const y = R(0.68) + (i === 0 || i === 10 ? 0 : i % 2 ? -7 : 7)
    return `${x.toFixed(1)},${y}`
  }).join(' ')

  const leverAng = -0.5 + s.L * 0.42
  const armAng = 0.15 + s.L * 0.45
  const ax = X(-2.08)
  const cable = `M64,40 C30,80 ${ax - 26},${AXY - 120} ${ax + 22 * Math.sin(armAng)},${AXY - 22 - 50 * Math.cos(armAng)}`

  const state = clutchState(s)

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      <line x1={10} x2={350} y1={AXY} y2={AXY} stroke={INK} strokeDasharray="10 4 2 4" strokeWidth={1.2} opacity={0.6} />
      <text x={350} y={AXY + 14} textAnchor="end" className="svg-cap">
        SHAFT AXIS
      </text>

      {/* primary drive */}
      <DPart id="primary">
        {band(-1.2, -1.04, 1.0, 1.5, C.mustard)}
        {band(-1.2, -1.04, 1.62, 2.3, C.mustard)}
        <text x={X(-1.0)} y={R(2.1)} className="svg-cap">
          ← FROM CRANK
        </text>
      </DPart>

      {/* basket */}
      <DPart id="basket">
        {band(-1.04, -0.94, 0.35, 1.6, C.steelDark)}
        {band(-0.99, 0.62, 1.46, 1.6, C.steelDark)}
      </DPart>

      {/* shaft + gearbox gear */}
      <DPart id="hub">
        {band(-2.1, 0.6, 0, 0.19, C.steel)}
        {band(-2.16, -1.86, 0.19, 0.7, C.teal)}
        {band(-0.92, 0.52, 0.19, 0.5, C.teal)}
        <text x={X(-2.0)} y={AXY + 14} textAnchor="middle" className="svg-cap">
          TO GEARBOX
        </text>
      </DPart>

      {/* plates */}
      {plates.map((p, i) => (
        <DPart key={i} id={p.type === 'F' ? 'friction' : 'steel'}>
          {p.type === 'F'
            ? band(p.x - p.th / 2, p.x + p.th / 2, 0.72, 1.45, C.tan, { fill: mixHeat(s.heat) })
            : band(p.x - p.th / 2, p.x + p.th / 2, 0.53, 1.24, C.steel)}
        </DPart>
      ))}

      {/* pressure plate + springs */}
      <DPart id="pressure">
        {band(xp - 0.07, xp + 0.07, 0.18, 1.1, C.blue)}
        {band(xp + 0.07, xp + 0.24, 0.0, 0.24, C.blue)}
      </DPart>
      <DPart id="springs">
        <polyline points={zig} fill="none" stroke={C.red} strokeWidth={3.2} strokeLinejoin="round" />
        {band(boltX - 0.035, boltX + 0.035, 0.52, 0.84, C.steel)}
      </DPart>

      {/* pushrod + release arm */}
      <DPart id="pushrod">
        <line x1={X(-2.12)} x2={X(xp - 0.08)} y1={AXY - 2} y2={AXY - 2} stroke={C.charcoal} strokeWidth={4} strokeLinecap="round" />
        <line x1={ax} y1={AXY - 4} x2={ax + 22 * Math.sin(armAng)} y2={AXY - 22 - 50 * Math.cos(armAng)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <circle cx={ax} cy={AXY - 4} r={5} fill={C.steelDark} stroke={INK} strokeWidth={1.6} />
      </DPart>

      {/* lever + cable */}
      <DPart id="lever">
        <path d={cable} fill="none" stroke={INK} strokeWidth={2.2} />
        <rect x={14} y={28} width={74} height={12} rx={6} fill={C.rubber} stroke={INK} strokeWidth={SW} />
        <g transform={`translate(66 44) rotate(${(leverAng * 180) / Math.PI})`}>
          <rect x={-60} y={-4} width={62} height={8} rx={4} fill={C.steel} stroke={INK} strokeWidth={SW} />
        </g>
        <circle cx={66} cy={44} r={4} fill={INK} />
        <text x={14} y={20} className="svg-cap">
          CLUTCH LEVER
        </text>
      </DPart>

      {/* torque flow */}
      <SvgFlow d={`M${X(-1.12)},${R(2.25)} L${X(-1.12)},${R(1.3)} L${X(-0.3)},${R(1.53)}`} color={FLOW.torque} offset={s.off.primary} />
      <SvgFlow d={`M${X(-0.3)},${R(1.38)} L${X(-0.3)},${R(0.62)}`} color={FLOW.torque} offset={s.off.plates} on={s.e > 0.02} />
      <SvgFlow d={`M${X(-0.6)},${R(0.34)} L${X(-2.3)},${R(0.34)}`} color={FLOW.torque} offset={s.off.output} on={s.outRpm > 5} />
      <SvgFlow d={cable} color={FLOW.cable} offset={s.off.cable} on={s.L > 0.02} width={2.5} />

      {/* engagement meter */}
      <g transform="translate(0 206)">
        <rect x={14} y={0} width={332} height={16} rx={8} fill="#EFE6D3" stroke={INK} strokeWidth={1.8} />
        <rect x={14} y={0} width={332 * 0.3} height={16} rx={8} fill={C.mint} opacity={0.7} />
        <rect x={14 + 332 * 0.3} y={0} width={332 * 0.48} height={16} fill={C.mustard} opacity={0.55} />
        <text x={20} y={30} className="svg-cap">
          ENGAGED
        </text>
        <text x={180} y={30} textAnchor="middle" className="svg-cap">
          FRICTION ZONE
        </text>
        <text x={340} y={30} textAnchor="end" className="svg-cap">
          DISENGAGED
        </text>
        <circle cx={Math.min(338, Math.max(22, 14 + s.L * 332))} cy={8} r={9} fill="#FBF7EE" stroke={INK} strokeWidth={2.4} />
      </g>
      <Readout x={8} y={252} w={108} label="ENGINE" value={`${fmt(Math.round(s.engineRpm / 10) * 10)} rpm`} />
      <Readout x={126} y={252} w={108} label="TO GEARBOX" value={`${fmt(Math.round(s.outRpm / 10) * 10)} rpm`} tone={s.e < 0.03 ? 'cool' : ''} />
      <Readout
        x={244}
        y={252}
        w={108}
        label={state === 'FRICTION ZONE' ? 'SLIP · FRICTION' : `SLIP · ${state}`}
        value={`${Math.round(s.slip * 100)}%`}
        tone={s.heat > 0.45 ? 'hot' : s.slip > 0.05 ? 'warn' : ''}
      />
    </svg>
  )
}

function mixHeat(h) {
  // tan → glowing orange as the plates heat up
  const a = [0xd9, 0xa0, 0x66]
  const b = [0xff, 0x6a, 0x1a]
  const m = a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, h)))
  return `rgb(${m.join(',')})`
}
