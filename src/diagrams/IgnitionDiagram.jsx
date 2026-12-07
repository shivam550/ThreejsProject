import { sims } from '../sim'
import { C } from '../theme'
import { useStore } from '../store'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

export default function IgnitionDiagram() {
  const s = sims.ignition
  const c = useStore((st) => st.controls.ignition)
  const vx = (v) => 20 + ((v - 11) / 4) * 320
  const S = s.scope
  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* charging chain */}
      <DPart id="stator">
        <circle cx={34} cy={40} r={20} fill={C.copper} stroke={INK} strokeWidth={SW} />
        <path d="M22,40 q6,-12 12,0 t12,0" fill="none" stroke={INK} strokeWidth={2} />
        <text x={34} y={74} textAnchor="middle" className="svg-cap">
          STATOR
        </text>
      </DPart>
      <DPart id="regrec">
        <rect x={84} y={24} width={56} height={32} rx={6} fill={C.charcoal} stroke={INK} strokeWidth={SW} />
        <path d="M100,40 h10 l8,-7 v14 l-8,-7 m8,-7 v14 h0 m0,-7 h10" stroke="#FBF7EE" strokeWidth={1.8} fill="none" />
        <text x={112} y={74} textAnchor="middle" className="svg-cap">
          REG/REC
        </text>
      </DPart>
      <DPart id="battery">
        <rect x={168} y={22} width={58} height={36} rx={6} fill={C.charcoal} stroke={INK} strokeWidth={SW} />
        <text x={197} y={45} textAnchor="middle" className="svg-val" fill="#FBF7EE">
          {s.batteryV.toFixed(1)}V
        </text>
        <text x={197} y={74} textAnchor="middle" className="svg-cap">
          BATTERY
        </text>
      </DPart>
      <DPart id="headlight">
        <circle cx={300} cy={40} r={16} fill={c.headlight ? '#FFE680' : '#D8D1C2'} stroke={INK} strokeWidth={SW} />
        <text x={300} y={74} textAnchor="middle" className="svg-cap">
          LIGHT
        </text>
      </DPart>
      <SvgFlow d="M54,40 L84,40" color={C.green} offset={s.off.charge} on={s.gen > 0.5} width={2.5} />
      <SvgFlow d="M140,40 L168,40" color={C.green} offset={s.net > 0 ? s.off.charge : -s.off.load} width={2.5} />
      <SvgFlow d="M226,40 L284,40" color={C.mustard} offset={s.off.load} on={c.headlight} width={2.5} />

      {/* ignition chain */}
      <DPart id="pickup">
        <rect x={14} y={104} width={50} height={26} rx={6} fill={C.sky} stroke={INK} strokeWidth={SW} />
        <text x={39} y={121} textAnchor="middle" className="svg-cap" fill={INK}>
          CRANK
        </text>
      </DPart>
      <DPart id="kill">
        <rect x={98} y={140} width={46} height={22} rx={6} fill={c.kill ? C.red : '#FBF7EE'} stroke={INK} strokeWidth={SW} />
        <text x={121} y={155} textAnchor="middle" className="svg-cap" fill={c.kill ? '#FFF8EC' : INK}>
          {c.kill ? 'KILLED' : 'RUN'}
        </text>
      </DPart>
      <DPart id="ecu">
        <rect x={92} y={98} width={58} height={36} rx={6} fill={C.teal} stroke={INK} strokeWidth={SW} />
        <text x={121} y={120} textAnchor="middle" className="svg-cap" fill="#FFF8EC">
          ECU
        </text>
      </DPart>
      <DPart id="coil">
        <rect x={186} y={98} width={52} height={36} rx={6} fill={C.purple} stroke={INK} strokeWidth={SW} />
        <path d="M196,116 q3,-8 6,0 t6,0 t6,0 t6,0 t6,0" fill="none" stroke="#FBF7EE" strokeWidth={1.8} />
        <rect x={190} y={130 - s.coil * 28} width={6} height={s.coil * 28} fill={C.mustard} opacity={0.9} />
      </DPart>
      <DPart id="plug">
        <rect x={282} y={100} width={22} height={34} rx={4} fill={C.white} stroke={INK} strokeWidth={SW} />
        <line x1={293} y1={134} x2={293} y2={142} stroke={INK} strokeWidth={2.4} />
        <line x1={288} y1={148} x2={298} y2={148} stroke={INK} strokeWidth={2.4} />
        {s.spark > 0.2 && <path d="M293,141 l-4,3 l5,1 l-3,3" stroke={C.purple} strokeWidth={2.2} fill="none" />}
      </DPart>
      <SvgFlow d="M64,117 L92,117" color={C.sky} offset={s.off.trigger} width={2} dash="3 4" />
      <SvgFlow d="M150,116 L186,116" color={C.mustard} offset={s.off.lowv} on={s.coil > 0.02} width={2.5} />
      <SvgFlow d="M238,116 L282,116" color={C.purple} offset={s.off.hv} on={s.spark > 0.1} width={3.5} />

      {/* coil scope */}
      <g transform="translate(14 172)">
        <text className="svg-cap">COIL CURRENT · SPARKS</text>
        <rect y={6} width={332} height={46} rx={8} fill="#FBF7EE" stroke={INK} strokeWidth={1.6} />
        <polyline points={S.map((p, i) => `${(6 + ((i + 120 - S.length) / 119) * 320).toFixed(1)},${(46 - p.c * 32).toFixed(1)}`).join(' ')} fill="none" stroke={C.purple} strokeWidth={2.2} />
        {S.map((p, i) => (p.s ? <line key={i} x1={6 + ((i + 120 - S.length) / 119) * 320} x2={6 + ((i + 120 - S.length) / 119) * 320} y1={10} y2={48} stroke={C.mustard} strokeWidth={2} /> : null))}
      </g>

      {/* battery voltage bar */}
      <g transform="translate(0 236)">
        <rect x={20} y={0} width={320} height={10} rx={5} fill="#EFE6D3" stroke={INK} strokeWidth={1.4} />
        <rect x={vx(12.2)} y={0} width={vx(14.5) - vx(12.2)} height={10} fill={C.mint} opacity={0.8} />
        <circle cx={Math.max(20, Math.min(340, vx(s.batteryV)))} cy={5} r={6} fill="#FBF7EE" stroke={INK} strokeWidth={2} />
        <text x={20} y={22} className="svg-cap">
          11 V
        </text>
        <text x={180} y={22} textAnchor="middle" className="svg-cap">
          BATTERY · HEALTHY 12.2–14.5 V
        </text>
        <text x={340} y={22} textAnchor="end" className="svg-cap">
          15 V
        </text>
      </g>
      <Readout x={8} y={264} w={108} label="TIMING" value={`${Math.round(s.advance)}° BTDC`} />
      <Readout x={126} y={264} w={108} label="STATOR OUT" value={`${s.gen.toFixed(1)} A`} />
      <Readout x={244} y={264} w={108} label="NET" value={`${s.net >= 0 ? '+' : ''}${s.net.toFixed(1)} A`} tone={s.net >= 0 ? 'cool' : 'warn'} />
    </svg>
  )
}
