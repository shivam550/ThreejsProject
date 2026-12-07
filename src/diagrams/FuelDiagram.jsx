import { sims } from '../sim'
import { afrLabel } from '../sim/fuel'
import { C, FLOW } from '../theme'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const box = (x, y, w, h, fill, text, textFill = INK) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={INK} strokeWidth={SW} />
    <text x={x + w / 2} y={y + h / 2 + 3.5} textAnchor="middle" className="svg-cap" fill={textFill}>
      {text}
    </text>
  </>
)

export default function FuelDiagram() {
  const s = sims.fuel
  const ax = (afr) => 20 + ((afr - 10) / 10) * 320
  const P = s.pulses
  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* sensors → ECU → injector */}
      <DPart id="sensors">
        {box(10, 14, 74, 26, C.purple, 'TPS', '#FFF8EC')}
        {box(10, 48, 74, 26, C.purple, 'MAP', '#FFF8EC')}
      </DPart>
      <DPart id="o2">{box(10, 82, 74, 26, C.copper, 'O₂ SENSOR', '#FFF8EC')}</DPart>
      <DPart id="ecu">{box(130, 34, 84, 56, C.charcoal, 'ECU', '#FFF8EC')}</DPart>
      <DPart id="injector">{box(262, 46, 86, 32, s.spraying ? C.mustard : C.red, s.spraying ? 'SPRAYING' : 'INJECTOR', s.spraying ? INK : '#FFF8EC')}</DPart>
      <DPart id="tank">{box(262, 104, 86, 26, C.red, `PUMP ${s.press.toFixed(1)} bar`, '#FFF8EC')}</DPart>
      {['M84,27 L130,48', 'M84,61 L130,62', 'M84,95 L130,76', 'M214,62 L262,62'].map((d, i) => (
        <g key={d}>
          <path d={d} stroke={INK} strokeWidth={1.4} fill="none" />
          <SvgFlow d={d} color={FLOW.signal} offset={s.off.signal * (i === 3 ? 1 : 1)} width={2} dash="3 4" />
        </g>
      ))}
      <path d="M305,104 L305,78" stroke={INK} strokeWidth={1.4} />
      <SvgFlow d="M305,104 L305,78" color={FLOW.fuel} offset={s.off.fuel} width={3} />
      <text x={130} y={110} className="svg-cap">
        {Math.round(s.map)} kPa · {Math.round(s.thr * 100)}% throttle
      </text>

      {/* injector pulse train */}
      <g transform="translate(14 140)">
        <text className="svg-cap">INJECTOR PULSES (WIDER = MORE FUEL)</text>
        <rect y={8} width={332} height={44} rx={8} fill="#FBF7EE" stroke={INK} strokeWidth={1.6} />
        <polyline
          points={P.map((p, i) => `${(6 + ((i + 120 - P.length) / 119) * 320).toFixed(1)},${p ? 18 : 44}`).join(' ')}
          fill="none"
          stroke={C.red}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      </g>

      {/* AFR gauge */}
      <g transform="translate(0 206)">
        <text x={20} y={0} className="svg-cap">
          AIR : FUEL RATIO
        </text>
        <rect x={20} y={8} width={320} height={16} rx={8} fill="#EFE6D3" stroke={INK} strokeWidth={1.6} />
        <rect x={ax(10)} y={8} width={ax(13.2) - ax(10)} height={16} rx={8} fill={C.mustard} opacity={0.6} />
        <rect x={ax(13.2)} y={8} width={ax(16) - ax(13.2)} height={16} fill={C.mint} opacity={0.8} />
        <rect x={ax(16)} y={8} width={ax(20) - ax(16)} height={16} rx={8} fill={C.red} opacity={0.45} />
        <line x1={ax(14.7)} x2={ax(14.7)} y1={4} y2={28} stroke={INK} strokeDasharray="2 2" />
        <text x={ax(11.5)} y={38} textAnchor="middle" className="svg-cap">
          RICH
        </text>
        <text x={ax(14.7)} y={38} textAnchor="middle" className="svg-cap">
          14.7 IDEAL
        </text>
        <text x={ax(18)} y={38} textAnchor="middle" className="svg-cap">
          LEAN
        </text>
        <path d={`M${ax(s.afr)},2 l-6,-8 h12z`} fill={INK} />
        <circle cx={ax(s.afr)} cy={16} r={6} fill="#FBF7EE" stroke={INK} strokeWidth={2.2} />
      </g>
      <Readout x={8} y={258} w={108} label="PULSE WIDTH" value={`${s.pw.toFixed(1)} ms`} />
      <Readout x={126} y={258} w={108} label="INJECTOR DUTY" value={`${Math.round(s.duty * 100)}%`} />
      <Readout x={244} y={258} w={108} label="MIXTURE" value={`${s.afr.toFixed(1)} ${afrLabel(s.afr)}`} tone={afrLabel(s.afr) === 'LEAN' ? 'hot' : afrLabel(s.afr) === 'RICH' ? 'warn' : 'cool'} />
    </svg>
  )
}
