import { sims } from '../sim'
import { BRAKES } from '../sim/brakes'
import { C, FLOW } from '../theme'
import { useStore } from '../store'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const WX = 290
const WYc = 112

export default function BrakesDiagram() {
  const s = sims.brakes
  const c = useStore((st) => st.controls.brakes)
  const lineColor = mix('#9DB6E8', '#2448A8', s.p)
  const padGap = 6 * (1 - Math.min(1, s.p / 0.12))
  const rot = (-s.wheelAngle * 180) / Math.PI

  // live chart (last 6 s)
  const H = s.history
  const cx0 = 14
  const cw = 332
  const cy0 = 214
  const ch = 70
  const px = (i) => cx0 + (i / 119) * cw
  const vy = (v) => cy0 + ch - (v / BRAKES.V0) * ch
  const poly = (fn) => H.map((h, i) => `${px(i + (120 - H.length)).toFixed(1)},${fn(h).toFixed(1)}`).join(' ')

  return (
    <svg viewBox="0 0 360 312" className="w-full h-auto select-none">
      {/* lever + master cylinder */}
      <DPart id="master">
        <rect x={12} y={30} width={62} height={26} rx={6} fill={C.charcoal} stroke={INK} strokeWidth={SW} />
        <rect x={20} y={14} width={30} height={16} rx={4} fill={C.sky} stroke={INK} strokeWidth={SW} />
        <g transform={`translate(70 58) rotate(${-18 + c.lever * 16})`}>
          <rect x={-2} y={-3} width={64} height={7} rx={3.5} fill={C.steel} stroke={INK} strokeWidth={SW} />
        </g>
        <text x={12} y={84} className="svg-cap">
          LEVER + MASTER
        </text>
      </DPart>

      {/* lines */}
      <DPart id="line">
        <path d="M74,43 L150,43" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <path d="M74,43 L150,43" stroke={lineColor} strokeWidth={4.5} strokeLinecap="round" />
        <path d={`M232,43 L${WX},43 L${WX},${WYc - 52}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M232,43 L${WX},43 L${WX},${WYc - 52}`} fill="none" stroke={lineColor} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      </DPart>
      <SvgFlow d="M74,43 L150,43" color={FLOW.fluid} offset={s.off.fluid} on={s.p > 0.02 || Math.abs(s.dp) > 0.05} width={2.5} />
      <SvgFlow d={`M232,43 L${WX},43 L${WX},${WYc - 52}`} color={FLOW.fluid} offset={s.off.fluid} on={s.p > 0.02 || Math.abs(s.dp) > 0.05} width={2.5} />

      {/* ABS modulator */}
      <DPart id="abs">
        <rect x={150} y={20} width={82} height={58} rx={8} fill={C.teal} stroke={INK} strokeWidth={SW} />
        {/* inlet / outlet valves */}
        <g transform="translate(160 32)">
          <rect width={26} height={18} rx={3} fill={s.absMode === 1 ? C.red : C.mint} stroke={INK} strokeWidth={1.6} />
          <text x={13} y={13} textAnchor="middle" className="svg-cap" fill={INK}>
            IN
          </text>
        </g>
        <g transform="translate(196 32)">
          <rect width={26} height={18} rx={3} fill={s.absMode === 1 ? C.mint : '#C9C2B5'} stroke={INK} strokeWidth={1.6} />
          <text x={13} y={13} textAnchor="middle" className="svg-cap" fill={INK}>
            OUT
          </text>
        </g>
        <circle cx={209} cy={64} r={8} fill={C.charcoal} stroke={INK} strokeWidth={1.6} />
        <path d={`M209,64 L${209 + 6 * Math.cos(s.off.fluid * 3)},${64 + 6 * Math.sin(s.off.fluid * 3)}`} stroke={C.white} strokeWidth={2} />
        <circle cx={166} cy={64} r={5} fill={s.absActive > 0 ? C.orange : c.abs ? C.green : '#777'} stroke={INK} strokeWidth={1.4} />
        <text x={176} y={68} className="svg-cap" fill={INK}>
          {c.abs ? (s.absActive > 0 ? 'PULSE' : 'ON') : 'OFF'}
        </text>
      </DPart>

      {/* wheel */}
      <DPart id="tyre">
        <circle cx={WX} cy={WYc} r={56} fill="none" stroke={INK} strokeWidth={16} />
        <circle cx={WX} cy={WYc} r={56} fill="none" stroke={C.rubber} strokeWidth={11} />
      </DPart>
      <DPart id="disc">
        <g transform={`rotate(${rot} ${WX} ${WYc})`}>
          <circle cx={WX} cy={WYc} r={42} fill={mix('#BAC4CE', '#FF8A3D', Math.min(1, s.p * (s.w / BRAKES.V0)) * 0.7)} stroke={INK} strokeWidth={SW} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2
            return <circle key={i} cx={WX + 34 * Math.cos(a)} cy={WYc + 34 * Math.sin(a)} r={2.4} fill={INK} opacity={0.6} />
          })}
        </g>
      </DPart>
      <DPart id="tonering">
        <g transform={`rotate(${rot} ${WX} ${WYc})`}>
          <circle cx={WX} cy={WYc} r={22} fill={C.mustard} stroke={INK} strokeWidth={SW} />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2
            return <line key={i} x1={WX + 15 * Math.cos(a)} y1={WYc + 15 * Math.sin(a)} x2={WX + 22 * Math.cos(a)} y2={WYc + 22 * Math.sin(a)} stroke={INK} strokeWidth={2} />
          })}
          <circle cx={WX} cy={WYc} r={6} fill={C.steel} stroke={INK} strokeWidth={1.6} />
        </g>
      </DPart>
      <DPart id="sensor">
        <rect x={WX - 52} y={WYc - 26} width={22} height={10} rx={3} fill={C.purple} stroke={INK} strokeWidth={1.6} transform={`rotate(35 ${WX - 41} ${WYc - 21})`} />
        <path d={`M${WX - 52},${WYc - 30} C${WX - 80},${WYc - 40} 220,110 196,78`} fill="none" stroke={C.purple} strokeWidth={2} />
      </DPart>
      <SvgFlow d={`M${WX - 52},${WYc - 30} C${WX - 80},${WYc - 40} 220,110 196,78`} color={FLOW.signal} offset={s.off.signal} width={2} dash="3 5" />

      {/* caliper + pads */}
      <DPart id="caliper">
        <rect x={WX - 18} y={WYc - 58} width={36} height={22} rx={5} fill={C.red} stroke={INK} strokeWidth={SW} />
      </DPart>
      <DPart id="pads">
        <rect x={WX - 14} y={WYc - 42 - padGap * 0.2} width={12} height={8} rx={2} fill={C.brown} stroke={INK} strokeWidth={1.4} transform={`translate(${-padGap} 0)`} />
        <rect x={WX + 2} y={WYc - 42 - padGap * 0.2} width={12} height={8} rx={2} fill={C.brown} stroke={INK} strokeWidth={1.4} transform={`translate(${padGap} 0)`} />
      </DPart>

      {/* readouts */}
      <Readout x={12} y={98} w={100} label="BIKE SPEED" value={`${Math.round(s.v * 3.6)} km/h`} />
      <Readout x={12} y={138} w={100} label="LINE PRESSURE" value={`${Math.round(s.p * 100)} bar`} />
      <Readout
        x={122}
        y={138}
        w={104}
        label="WHEEL"
        value={s.skid ? 'LOCKED' : s.stopped ? 'STOPPED' : `${Math.round(s.slip * 100)}% slip`}
        tone={s.skid ? 'hot' : s.slip > 0.15 ? 'warn' : ''}
      />
      <Readout x={122} y={98} w={104} label="DECEL" value={`${(s.decel / BRAKES.G).toFixed(2)} g`} />

      {/* live chart */}
      <g>
        <rect x={cx0 - 6} y={cy0 - 22} width={cw + 12} height={ch + 40} rx={10} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
        <text x={cx0} y={cy0 - 8} className="svg-cap">
          LAST 6 s
        </text>
        <g transform={`translate(${cx0 + 70} ${cy0 - 12})`} className="svg-cap">
          <line x1={0} x2={14} y1={0} y2={0} stroke={INK} strokeWidth={2.4} />
          <text x={18} y={4}>
            BIKE
          </text>
          <line x1={52} x2={66} y1={0} y2={0} stroke={C.blue} strokeWidth={2.4} />
          <text x={70} y={4}>
            WHEEL
          </text>
          <rect x={112} y={-4} width={14} height={8} fill={C.red} opacity={0.3} />
          <text x={130} y={4}>
            PRESSURE
          </text>
          <rect x={186} y={-4} width={14} height={8} fill={C.orange} opacity={0.45} />
          <text x={204} y={4}>
            ABS
          </text>
        </g>
        {H.map((h, i) =>
          h.abs ? <rect key={i} x={px(i + (120 - H.length))} y={cy0} width={cw / 119 + 0.5} height={ch} fill={C.orange} opacity={0.22} /> : null,
        )}
        {H.length > 1 && (
          <>
            <polygon
              points={`${px(120 - H.length)},${cy0 + ch} ${poly((h) => cy0 + ch - h.p * ch)} ${px(119)},${cy0 + ch}`}
              fill={C.red}
              opacity={0.22}
            />
            <polyline points={poly((h) => vy(h.v))} fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
            <polyline points={poly((h) => vy(h.w))} fill="none" stroke={C.blue} strokeWidth={2.2} strokeLinejoin="round" />
          </>
        )}
        <line x1={cx0} x2={cx0 + cw} y1={cy0 + ch} y2={cy0 + ch} stroke={INK} strokeWidth={1.4} />
      </g>
    </svg>
  )
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  const k = Math.max(0, Math.min(1, t))
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`
}
