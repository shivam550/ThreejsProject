import { sims } from '../sim'
import { SUSP, comfortLabel } from '../sim/suspension'
import { C, FLOW } from '../theme'
import { useStore } from '../store'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const K = 220 // px per unit of displacement (exaggerated)
const zig = (x, y0, y1, w = 10, n = 7) => {
  const pts = [`${x},${y0}`]
  for (let i = 1; i < n; i++) pts.push(`${x + (i % 2 ? w : -w)},${y0 + ((y1 - y0) * i) / n}`)
  pts.push(`${x},${y1}`)
  return pts.join(' ')
}

export default function SuspensionDiagram() {
  const s = sims.suspension
  const c = useStore((st) => st.controls.suspension)
  const roadY = 232 - s.road * K
  const wheelY = 196 - s.zu * K
  const bodyY = 78 - s.zs * K
  const cx = 82
  const label = comfortLabel(s, c)

  const H = s.history
  const gx = 172
  const gw = 176
  const gy = 30
  const gh = 160
  const px = (i) => gx + (i / 149) * gw
  const py = (v, off) => gy + off - v * K * 0.6
  const line = (key, off) => H.map((h, i) => `${px(i + 150 - H.length).toFixed(1)},${py(h[key], off).toFixed(1)}`).join(' ')

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* road */}
      <path d={`M14,${roadY} L150,${roadY}`} stroke={INK} strokeWidth={3} />
      <path d={`M14,${roadY + 3} L150,${roadY + 3} L150,${roadY + 14} L14,${roadY + 14}Z`} fill={C.asphalt} opacity={0.5} />

      {/* tyre spring */}
      <DPart id="tyre">
        <polyline points={zig(cx, wheelY + 16, roadY, 6, 5)} fill="none" stroke={INK} strokeWidth={2} />
        <circle cx={cx} cy={wheelY} r={16} fill={C.rubber} stroke={INK} strokeWidth={SW} />
        <text x={cx + 24} y={wheelY + 4} className="svg-cap">
          WHEEL
        </text>
      </DPart>

      {/* spring + damper in parallel */}
      <DPart id="spring">
        <polyline points={zig(cx - 22, bodyY + 22, wheelY - 16, 10, 9)} fill="none" stroke={C.red} strokeWidth={3} strokeLinejoin="round" />
      </DPart>
      <DPart id="damper">
        <rect x={cx + 12} y={(bodyY + wheelY) / 2 - 4} width={20} height={(wheelY - 16) - ((bodyY + wheelY) / 2 - 4)} fill={C.mustard} stroke={INK} strokeWidth={SW} />
        <line x1={cx + 22} y1={bodyY + 22} x2={cx + 22} y2={(bodyY + wheelY) / 2 + 10} stroke={INK} strokeWidth={3} />
      </DPart>
      <DPart id="valve">
        <rect x={cx + 13} y={(bodyY + wheelY) / 2 + 8} width={18} height={5} fill={C.copper} stroke={INK} strokeWidth={1.4} />
      </DPart>
      <SvgFlow d={`M${cx + 36},${(bodyY + wheelY) / 2 + 22} L${cx + 36},${(bodyY + wheelY) / 2 - 2}`} color={FLOW.oil} offset={s.off.oil} width={2.5} dash="4 4" />

      {/* sprung mass */}
      <DPart id="frame">
        <rect x={cx - 52} y={bodyY - 22} width={104} height={44} rx={8} fill={C.blue} stroke={INK} strokeWidth={SW} />
        <text x={cx} y={bodyY + 4} textAnchor="middle" className="svg-val" fill="#FBF7EE">
          BODY
        </text>
      </DPart>
      <DPart id="preload">
        <rect x={cx - 34} y={bodyY + 20} width={24} height={6} rx={2} fill={C.purple} stroke={INK} strokeWidth={1.4} />
      </DPart>

      {/* history chart */}
      <g>
        <rect x={gx - 6} y={gy - 18} width={gw + 12} height={gh + 26} rx={10} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
        <text x={gx} y={gy - 5} className="svg-cap">
          LAST 5 s
        </text>
        {[
          ['b', 30, C.red, 'BODY'],
          ['u', 85, C.blue, 'WHEEL'],
          ['r', 140, INK, 'ROAD'],
        ].map(([k, off, col, n]) => (
          <g key={k}>
            <line x1={gx} x2={gx + gw} y1={gy + off} y2={gy + off} stroke={INK} strokeOpacity={0.08} />
            <text x={gx + gw} y={gy + off - 18} textAnchor="end" className="svg-cap" fill={col}>
              {n}
            </text>
            {H.length > 1 && <polyline points={line(k, off)} fill="none" stroke={col} strokeWidth={2.2} strokeLinejoin="round" />}
          </g>
        ))}
      </g>

      <Readout x={8} y={258} w={108} label="TRAVEL" value={`${Math.round((s.zu - s.zs) * SUSP.UNIT_MM)} mm`} tone={s.peakTravel > 90 ? 'hot' : ''} />
      <Readout x={126} y={258} w={108} label="BODY MOVES" value={`${Math.round(s.zs * SUSP.UNIT_MM)} mm`} />
      <Readout x={244} y={258} w={108} label="RIDE" value={label} tone={label === 'PLUSH' ? 'cool' : label === 'FIRM' ? 'warn' : 'hot'} />
    </svg>
  )
}
