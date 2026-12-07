import { sims } from '../sim'
import { GEARBOX, roadSpeed } from '../sim/gearbox'
import { fmt } from '../sim/util'
import { C, FLOW } from '../theme'
import { DPart, SvgFlow, INK, SW, Readout } from './common'

const YI = 46
const YO = 112
const XS = [0, 70, 120, 170, 220, 270]
const NAMES = ['N', '1', '2', '3', '4', '5']

export default function GearboxDiagram() {
  const s = sims.gearbox
  const h = (r) => r * 34

  // speed-per-gear chart
  const cx = 34
  const cy = 176
  const cw = 312
  const ch = 96
  const vmax = 200
  const X = (rpm) => cx + (rpm / GEARBOX.REDLINE) * cw
  const Y = (v) => cy + ch - (v / vmax) * ch

  const pathFor = (g) => `M${XS[g] + 6},${YI - 26} L${XS[g] + 6},${YO + 26}`

  return (
    <svg viewBox="0 0 360 300" className="w-full h-auto select-none">
      {/* shafts */}
      <DPart id="input">
        <line x1={40} x2={340} y1={YI} y2={YI} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <line x1={40} x2={340} y1={YI} y2={YI} stroke={C.teal} strokeWidth={4} strokeLinecap="round" />
        <text x={340} y={YI - 30} textAnchor="end" className="svg-cap">
          FROM CLUTCH →
        </text>
      </DPart>
      <DPart id="output">
        <line x1={20} x2={320} y1={YO} y2={YO} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <line x1={20} x2={320} y1={YO} y2={YO} stroke={C.blue} strokeWidth={5} strokeLinecap="round" />
      </DPart>
      <DPart id="sprocket">
        <rect x={14} y={YO - 22} width={12} height={44} rx={3} fill={C.charcoal} stroke={INK} strokeWidth={SW} />
        <text x={8} y={YO + 38} className="svg-cap">
          TO CHAIN
        </text>
      </DPart>

      {/* gear pairs */}
      {[1, 2, 3, 4, 5].map((g) => {
        const rin = 1.5 / (1 + GEARBOX.RATIOS[g])
        const rout = 1.5 - rin
        const on = s.gear === g
        return (
          <g key={g}>
            <DPart id="gears">
              <rect x={XS[g]} y={YI - h(rin)} width={12} height={h(rin) * 2} rx={2} fill={C.teal} stroke={INK} strokeWidth={SW} opacity={on || !s.gear ? 1 : 0.55} />
              <rect x={XS[g]} y={YO - h(rout)} width={12} height={h(rout) * 2} rx={2} fill={C.mustard} stroke={INK} strokeWidth={SW} opacity={on || !s.gear ? 1 : 0.55} />
              <text x={XS[g] + 6} y={YO + h(rout) + 12} textAnchor="middle" className="svg-cap" fill={on ? INK : undefined}>
                {g}
              </text>
            </DPart>
            <DPart id="dogs">
              <rect x={XS[g] + 18 - s.dogs[g] * 6} y={YO - 13} width={6} height={26} rx={2} fill={C.red} stroke={INK} strokeWidth={1.6} />
            </DPart>
            <SvgFlow d={pathFor(g)} color={FLOW.torque} offset={s.off.torque} on={on && s.dogs[g] > 0.8} />
          </g>
        )
      })}
      {s.gear > 0 && s.dogs[s.gear] > 0.8 && (
        <>
          <SvgFlow d={`M340,${YI - 26} L${XS[s.gear] + 6},${YI - 26}`} color={FLOW.torque} offset={s.off.torque} />
          <SvgFlow d={`M${XS[s.gear] + 6},${YO + 26} L20,${YO + 26}`} color={FLOW.torque} offset={s.off.torque} />
        </>
      )}

      {/* speed per gear */}
      <g>
        <text x={cx + cw} y={cy - 6} textAnchor="end" className="svg-cap">
          ROAD SPEED (km/h) PER GEAR
        </text>
        {[0, 50, 100, 150, 200].map((v) => (
          <g key={v}>
            <line x1={cx} x2={cx + cw} y1={Y(v)} y2={Y(v)} stroke={INK} strokeOpacity={0.08} />
            <text x={cx - 4} y={Y(v) + 3} textAnchor="end" className="svg-cap">
              {v}
            </text>
          </g>
        ))}
        {[1, 2, 3, 4, 5].map((g) => (
          <g key={g}>
            <line x1={X(0)} y1={Y(0)} x2={X(GEARBOX.REDLINE)} y2={Y(roadSpeed(GEARBOX.REDLINE, g))} stroke={s.gear === g ? C.orange : INK} strokeOpacity={s.gear === g ? 1 : 0.25} strokeWidth={s.gear === g ? 3 : 1.6} />
            <text x={X(GEARBOX.REDLINE) - 2} y={Y(roadSpeed(GEARBOX.REDLINE, g)) - 4} textAnchor="end" className="svg-cap">
              {NAMES[g]}
            </text>
          </g>
        ))}
        {s.gear > 0 && <circle cx={X(s.rpm)} cy={Y(s.speed)} r={6} fill={C.orange} stroke={INK} strokeWidth={2} />}
        <line x1={cx} x2={cx + cw} y1={cy + ch} y2={cy + ch} stroke={INK} strokeWidth={1.4} />
        <text x={cx + cw} y={cy + ch + 14} textAnchor="end" className="svg-cap">
          ENGINE RPM → {fmt(GEARBOX.REDLINE)}
        </text>
      </g>
      <Readout x={42} y={182} w={118} label="GEAR · SPEED" value={s.gear ? `${NAMES[s.gear]} · ${Math.round(s.speed)} km/h` : 'NEUTRAL'} tone={s.gear ? '' : 'cool'} />
    </svg>
  )
}
