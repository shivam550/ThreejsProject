import { sims } from '../sim'
import { COOL, tempLabel } from '../sim/cooling'
import { C } from '../theme'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const tempFill = (t) => {
  const k = Math.max(0, Math.min(1, (t - 25) / 85))
  const a = [0x3d, 0x6f, 0xd1]
  const m = [0xf2, 0xb6, 0x32]
  const b = [0xe5, 0x53, 0x3d]
  const mix = (p, q, u) => p.map((v, i) => Math.round(v + (q[i] - v) * u))
  const col = k < 0.6 ? mix(a, m, k / 0.6) : mix(m, b, (k - 0.6) / 0.4)
  return `rgb(${col.join(',')})`
}

export default function CoolingDiagram() {
  const s = sims.cooling
  const H = s.history
  const gx = 20
  const gy = 168
  const gw = 320
  const gh = 70
  const tx = (i) => gx + ((i + 150 - H.length) / 149) * gw
  const ty = (t) => gy + gh - ((t - 20) / 110) * gh
  const needle = ((Math.max(40, Math.min(130, s.temp)) - 40) / 90) * 180 - 180

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* loop */}
      <DPart id="jacket">
        <rect x={150} y={22} width={70} height={70} rx={10} fill={tempFill(s.temp)} stroke={INK} strokeWidth={SW} />
        <text x={185} y={60} textAnchor="middle" className="svg-cap" fill={INK}>
          ENGINE
        </text>
      </DPart>
      <DPart id="thermostat">
        <rect x={232} y={30} width={26} height={22} rx={5} fill={C.mustard} stroke={INK} strokeWidth={SW} />
        <line x1={238} y1={41} x2={252} y2={41 - s.thermo * 8} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </DPart>
      <DPart id="radiator">
        <rect x={20} y={20} width={70} height={74} rx={6} fill={C.steelDark} stroke={INK} strokeWidth={SW} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={26} x2={84} y1={30 + i * 9} y2={30 + i * 9} stroke={C.steel} strokeWidth={2} />
        ))}
      </DPart>
      <DPart id="fan">
        <g transform={`rotate(${(s.fanAngle * 180) / Math.PI} 55 112)`}>
          <ellipse cx={55} cy={104} rx={4} ry={8} fill={s.fan ? C.charcoal : '#B8B0A2'} />
          <ellipse cx={55} cy={120} rx={4} ry={8} fill={s.fan ? C.charcoal : '#B8B0A2'} />
        </g>
        <text x={68} y={116} className="svg-cap">
          FAN {s.fan ? 'ON' : 'OFF'}
        </text>
      </DPart>
      <DPart id="pump">
        <circle cx={185} cy={130} r={14} fill={C.teal} stroke={INK} strokeWidth={SW} />
        <line x1={185 - 9 * Math.cos(s.pumpAngle)} y1={130 - 9 * Math.sin(s.pumpAngle)} x2={185 + 9 * Math.cos(s.pumpAngle)} y2={130 + 9 * Math.sin(s.pumpAngle)} stroke="#FBF7EE" strokeWidth={2.4} />
      </DPart>
      {/* pipes */}
      <path d="M258,41 L290,41 L290,10 L55,10 L55,20" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={0.85} />
      <path d="M55,94 L55,96 M90,130 L171,130" fill="none" stroke={INK} strokeWidth={6} />
      <path d="M90,80 L110,80 L110,130" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M199,130 L240,130 L240,92 L220,92" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M220,41 L232,41" stroke={INK} strokeWidth={6} />
      <path d="M245,52 L245,112 L199,124" fill="none" stroke={INK} strokeWidth={3} strokeDasharray="4 3" />
      <SvgFlow d="M258,41 L290,41 L290,10 L55,10 L55,20" color={C.red} offset={s.off.radiator} on={s.thermo > 0.03} />
      <SvgFlow d="M90,80 L110,80 L110,130 L171,130" color={C.blue} offset={s.off.radiator} on={s.thermo > 0.03} />
      <SvgFlow d="M199,130 L240,130 L240,92 L220,92" color={C.mustard} offset={s.off.engine} />
      <SvgFlow d="M245,52 L245,112 L199,124" color={C.mustard} offset={s.off.bypass} on={s.thermo < 0.97} width={2.5} />
      <SvgFlow d="M4,30 L20,30 M4,57 L20,57 M4,84 L20,84" color="#7CC4E8" offset={s.off.air} width={2.5} />
      <text x={262} y={60} className="svg-cap">
        {Math.round(s.thermo * 100)}%
      </text>

      {/* gauge */}
      <g transform="translate(318 120)">
        <path d="M-32,0 A32,32 0 0 1 32,0" fill="none" stroke="#EFE6D3" strokeWidth={10} />
        <path d="M14,-29 A32,32 0 0 1 32,0" fill="none" stroke={C.red} strokeWidth={10} />
        <path d="M-32,0 A32,32 0 0 1 32,0" fill="none" stroke={INK} strokeWidth={1.4} />
        <line x1={0} y1={0} x2={28 * Math.cos((needle * Math.PI) / 180)} y2={28 * Math.sin((needle * Math.PI) / 180)} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <circle r={4} fill={INK} />
        <text x={-30} y={14} className="svg-cap">
          C
        </text>
        <text x={26} y={14} className="svg-cap">
          H
        </text>
      </g>

      {/* temperature history */}
      <rect x={gx - 6} y={gy - 18} width={gw + 12} height={gh + 26} rx={10} fill="#FBF7EE" stroke={INK} strokeWidth={1.8} />
      <text x={gx} y={gy - 5} className="svg-cap">
        COOLANT °C · LAST 30 s
      </text>
      <rect x={gx} y={ty(COOL.OPEN_FULL)} width={gw} height={ty(COOL.OPEN_START) - ty(COOL.OPEN_FULL)} fill={C.mint} opacity={0.45} />
      <line x1={gx} x2={gx + gw} y1={ty(COOL.BOIL)} y2={ty(COOL.BOIL)} stroke={C.red} strokeDasharray="4 3" />
      <text x={gx + gw} y={ty(COOL.BOIL) - 3} textAnchor="end" className="svg-cap" fill={C.red}>
        BOIL {COOL.BOIL}
      </text>
      <text x={gx + gw} y={ty(COOL.OPEN_START) + 9} textAnchor="end" className="svg-cap">
        THERMOSTAT RANGE
      </text>
      {H.map((h, i) => (h.f ? <rect key={i} x={tx(i)} y={gy} width={gw / 149 + 0.5} height={gh} fill={C.orange} opacity={0.18} /> : null))}
      {H.length > 1 && <polyline points={H.map((h, i) => `${tx(i).toFixed(1)},${ty(h.t).toFixed(1)}`).join(' ')} fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />}

      <Readout x={8} y={262} w={108} label="COOLANT" value={`${Math.round(s.temp)} °C`} tone={s.temp >= COOL.BOIL ? 'hot' : s.temp > 100 ? 'warn' : ''} />
      <Readout x={126} y={262} w={108} label="THERMOSTAT" value={`${Math.round(s.thermo * 100)}% open`} />
      <Readout x={244} y={262} w={108} label="STATUS" value={tempLabel(s.temp)} tone={s.temp >= COOL.BOIL ? 'hot' : s.temp < 60 ? 'cool' : ''} />
    </svg>
  )
}
