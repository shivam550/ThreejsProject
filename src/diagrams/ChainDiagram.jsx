import { sims } from '../sim'
import { slackStatus } from '../sim/chain'
import { C, FLOW } from '../theme'
import { useStore } from '../store'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

export default function ChainDiagram() {
  const s = sims.chain
  const c = useStore((st) => st.controls.chain)
  const k = 2.1 // px per tooth radius
  const rf = c.front * k
  const rr = c.rear * k * 0.72
  const fx = 70
  const fy = 82
  const rx = 262
  const ry = 82
  const sag = (Math.max(c.slack, 8) - 8) * 0.55
  const midX = (fx + rx) / 2
  const lowY = (fy + rf + ry + rr) / 2 + sag
  const loop = `M${rx},${ry - rr} L${fx},${fy - rf} A${rf},${rf} 0 0 0 ${fx},${fy + rf} Q${midX},${lowY + sag} ${rx},${ry + rr} A${rr},${rr} 0 0 0 ${rx},${ry - rr}Z`
  const status = slackStatus(c.slack)
  const ratio = c.rear / c.front
  const stock = 45 / 15
  const accel = ratio / stock
  const top = stock / ratio

  const teeth = (cx, cy, r, n, ang) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + ang
      return <line key={i} x1={cx + (r - 3) * Math.cos(a)} y1={cy + (r - 3) * Math.sin(a)} x2={cx + (r + 3) * Math.cos(a)} y2={cy + (r + 3) * Math.sin(a)} stroke={INK} strokeWidth={1.6} />
    })

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      <DPart id="swingarm">
        <line x1={fx + 10} y1={fy + 8} x2={rx} y2={ry + 8} stroke={C.blue} strokeWidth={10} strokeLinecap="round" opacity={0.5} />
      </DPart>
      <DPart id="chain">
        <path d={loop} fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d={loop} fill="none" stroke={status === 'GOOD' ? C.steel : C.red} strokeWidth={4} strokeDasharray="5 3" strokeDashoffset={-s.chainOff * 60} />
      </DPart>
      <DPart id="front">
        <circle cx={fx} cy={fy} r={rf} fill={C.charcoal} stroke={INK} strokeWidth={SW} />
        {teeth(fx, fy, rf, c.front, -s.frontAngle)}
        <circle cx={fx} cy={fy} r={4} fill={C.steel} />
        <text x={fx} y={fy + rf + 16} textAnchor="middle" className="svg-cap">
          {c.front}T
        </text>
      </DPart>
      <DPart id="rear">
        <circle cx={rx} cy={ry} r={rr} fill={C.mustard} stroke={INK} strokeWidth={SW} />
        {teeth(rx, ry, rr, c.rear, -s.rearAngle)}
        <line x1={rx} y1={ry} x2={rx + rr * 0.7 * Math.cos(-s.rearAngle)} y2={ry + rr * 0.7 * Math.sin(-s.rearAngle)} stroke={INK} strokeWidth={2} />
        <circle cx={rx} cy={ry} r={5} fill={C.steel} stroke={INK} strokeWidth={1.4} />
        <text x={rx} y={ry + rr + 14} textAnchor="middle" className="svg-cap">
          {c.rear}T
        </text>
      </DPart>
      <SvgFlow d={`M${rx - 10},${ry - rr - 8} L${fx + 10},${fy - rf - 8}`} color={FLOW.torque} offset={s.off.torque} width={2.5} />

      {/* slack measurement */}
      <g>
        <line x1={midX} x2={midX} y1={(fy + rf + ry + rr) / 2} y2={lowY + sag / 2 + 1} stroke={status === 'GOOD' ? C.teal : C.red} strokeWidth={2} />
        <text x={midX + 6} y={lowY + 4} className="svg-cap" fill={status === 'GOOD' ? C.teal : C.red}>
          {c.slack} mm · {status}
        </text>
      </g>

      {/* maths */}
      <g transform="translate(12 166)">
        <rect width={336} height={44} rx={10} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
        <text x={12} y={16} className="svg-cap">
          FINAL DRIVE RATIO = REAR ÷ FRONT
        </text>
        <text x={12} y={35} className="svg-val" fill={INK}>
          {c.rear} ÷ {c.front} = {ratio.toFixed(2)} : 1 · ×{ratio.toFixed(2)} torque
        </text>
      </g>
      {[
        ['ACCELERATION', accel, C.red],
        ['TOP SPEED', top, C.blue],
      ].map(([n, v, col], i) => (
        <g key={n} transform={`translate(12 ${222 + i * 20})`}>
          <text y={11} className="svg-cap">
            {n}
          </text>
          <rect x={96} y={2} width={150} height={10} rx={5} fill="#EFE6D3" stroke={INK} strokeWidth={1.2} />
          <rect x={96} y={2} width={Math.min(150, 75 * v)} height={10} rx={5} fill={col} />
          <line x1={171} x2={171} y1={-1} y2={15} stroke={INK} strokeWidth={1.4} strokeDasharray="2 2" />
          <text x={252} y={11} className="svg-cap">
            {v >= 1 ? '+' : ''}
            {Math.round((v - 1) * 100)}% vs 15/45
          </text>
        </g>
      ))}
      <Readout x={12} y={262} w={160} label="ROAD SPEED" value={`${Math.round(s.speed)} km/h`} />
      <Readout x={188} y={262} w={160} label="WHEEL" value={`${Math.round(s.wheelRpm)} rpm`} />
    </svg>
  )
}
