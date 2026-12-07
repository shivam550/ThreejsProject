import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { cylX, gearX, box, rbox, ringX } from '../three/geo'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { GEARBOX } from '../sim/gearbox'
import { fmt } from '../sim/util'

const SY = 1.75 // shaft height
const ZI = -0.75 // input shaft z
const ZO = 0.75 // output shaft z
const XS = [0, -1.7, -0.85, 0, 0.85, 1.7] // gear-pair positions (index = gear)
const CD = ZO - ZI
const radii = (g) => {
  const rin = CD / (1 + GEARBOX.RATIOS[g])
  return [rin + 0.03, CD - rin + 0.03]
}
const GEAR_NAMES = ['N', '1st', '2nd', '3rd', '4th', '5th']

function makeGeo() {
  const g = { pairs: [] }
  for (let i = 1; i <= 5; i++) {
    const [ri, ro] = radii(i)
    g.pairs[i] = {
      in: gearX(ri, Math.round(ri * 34), 0.24, 0.13, 0.08),
      out: gearX(ro, Math.round(ro * 34), 0.24, 0.15, 0.08),
    }
  }
  Object.assign(g, {
    inShaft: cylX(0.13, 5.4, 20),
    outShaft: cylX(0.15, 5.6, 20),
    dog: ringX(0.15, 0.34, 0.16),
    lug: box(0.12, 0.08, 0.08),
    clutchHub: cylX(0.62, 0.3, 32),
    sprocket: gearX(0.5, 15, 0.14, 0.15, 0.12),
    drum: cylX(0.32, 3.7, 32),
    groove: ringX(0.3, 0.335, 0.06),
    drumPin: box(0.16, 0.12, 0.12),
    forkRod: cylX(0.05, 4.0, 10),
    fork: box(0.07, 0.6, 0.12),
    forkClaw: box(0.07, 0.12, 0.42),
    caseBack: rbox(6.0, 2.9, 0.16, 0.05),
    caseFloor: rbox(6.0, 0.18, 3.0, 0.05),
    shiftShaft: cylX(0.06, 0.8, 10),
    pedalArm: rbox(0.1, 0.1, 1.3, 0.04),
    pedalPeg: cylX(0.08, 0.36, 12),
    bearing: cylX(0.26, 0.14, 20),
  })
  return g
}

export default function GearboxScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.gearbox

  const inSpin = useRef()
  const outSpin = useRef()
  const freeGears = useRef([])
  const dogs = useRef([])
  const forks = useRef([])
  const drum = useRef()
  const pedal = useRef()
  const kick = useRef({ gear: 0, t: 0, dir: 0 })

  useFrame((_, dt) => {
    inSpin.current.rotation.x = s.inAngle
    outSpin.current.rotation.x = s.outAngle
    for (let g = 1; g <= 5; g++) {
      if (freeGears.current[g]) freeGears.current[g].rotation.x = s.gearAngles[g]
      const shift = -0.15 * s.dogs[g]
      if (dogs.current[g]) {
        dogs.current[g].position.x = XS[g] + 0.3 + shift
        dogs.current[g].rotation.x = s.outAngle
      }
      if (forks.current[g]) forks.current[g].position.x = XS[g] + 0.3 + shift
    }
    drum.current.rotation.x = s.drum
    const k = kick.current
    if (k.gear !== s.gear) {
      k.dir = s.gear === 1 || (k.gear !== 0 && s.gear < k.gear) ? 1 : -1
      k.t = 1
      k.gear = s.gear
    }
    k.t = Math.max(0, k.t - dt * 4)
    pedal.current.rotation.x = k.dir * 0.3 * Math.sin(k.t * Math.PI)
  })

  const torquePath = (g) => [
    [2.8, SY + 0.85, ZI],
    [XS[g] + 0.2, SY + 0.85, ZI],
    [XS[g], SY + 0.55, 0],
    [XS[g] - 0.2, SY + 1.0, ZO],
    [-2.7, SY + 1.0, ZO],
    [-2.95, SY + 0.6, ZO + 0.2],
  ]

  return (
    <Diorama
      props={[
        { type: 'can', position: [3.8, 0, 3.6], rotation: 0.4 },
        { type: 'bolts', position: [-3.6, 0, 3.4] },
        { type: 'crate', position: [3.7, 0, -3.6], rotation: 0.2 },
        { type: 'grass', position: [-3.9, 0, -3.7] },
      ]}
    >
      {/* cutaway case */}
      <Part geometry={G.caseBack} color={C.steel} position={[0, 1.45, -1.75]} />
      <Part geometry={G.caseFloor} color={C.steelDark} position={[0, 0.09, 0]} />
      {[-2.65, 2.65].map((x) =>
        [ZI, ZO].map((z) => <Part key={`${x}${z}`} geometry={G.bearing} color={C.charcoal} position={[x, SY, z]} ow={2} />),
      )}

      {/* input shaft + its fixed gears + clutch hub stub */}
      <group position={[0, SY, ZI]}>
        <group ref={inSpin}>
          <Part geometry={G.inShaft} color={C.steel} part="input" position={[0.1, 0, 0]} />
          {[1, 2, 3, 4, 5].map((g) => (
            <Part key={g} geometry={G.pairs[g].in} color={C.teal} part="gears" position={[XS[g], 0, 0]} ow={2.2} />
          ))}
          <Part geometry={G.clutchHub} color={C.teal} part="input" position={[2.95, 0, 0]} />
        </group>
        <Label part="input" text="INPUT SHAFT" position={[2.95, 0.62, 0]} stem={18} />
        <Label part="gears" text="GEAR PAIRS" position={[XS[2], 0.6, 0]} stem={60} />
      </group>

      {/* output shaft: free-spinning gears, dog rings, sprocket */}
      <group position={[0, SY, ZO]}>
        {[1, 2, 3, 4, 5].map((g) => (
          <group key={g} ref={(el) => (freeGears.current[g] = el)} position={[XS[g], 0, 0]}>
            <Part geometry={G.pairs[g].out} color={C.mustard} part="gears" ow={2.2} />
          </group>
        ))}
        <group ref={outSpin}>
          <Part geometry={G.outShaft} color={C.blue} part="output" position={[-0.1, 0, 0]} />
          <Part geometry={G.sprocket} color={C.charcoal} part="sprocket" position={[-2.95, 0, 0]} />
        </group>
        {[1, 2, 3, 4, 5].map((g) => (
          <group key={g} ref={(el) => (dogs.current[g] = el)} position={[XS[g] + 0.3, 0, 0]}>
            <Part geometry={G.dog} color={C.red} part="dogs" ow={2} />
            {[0, 1, 2, 3].map((i) => {
              const a = (i / 4) * Math.PI * 2
              return <Part key={i} geometry={G.lug} color={C.red} part="dogs" position={[-0.12, 0.25 * Math.cos(a), 0.25 * Math.sin(a)]} outline={false} />
            })}
          </group>
        ))}
        <Label part="output" text="OUTPUT SHAFT" position={[2.3, 0.15, 0.1]} stem={16} />
        <Label part="dogs" text="DOG RINGS" position={[XS[4] + 0.3, 0.35, 0.1]} stem={46} />
        <Label part="sprocket" text="FRONT SPROCKET" position={[-2.95, 0.5, 0]} stem={16} />
      </group>

      {/* shift drum, fork rod and forks */}
      <group position={[0, 0.55, 0]}>
        <group ref={drum}>
          <Part geometry={G.drum} color={C.purple} part="drum" />
          {[1, 2, 3, 4, 5].map((g) => (
            <group key={g}>
              <Part geometry={G.groove} color={C.charcoal} part="drum" position={[XS[g] + 0.3, 0, 0]} outline={false} />
              <Part
                geometry={G.drumPin}
                color={C.white}
                part="drum"
                position={[XS[g] + 0.3, 0.3 * Math.cos((g * Math.PI * 2) / 6 + Math.PI), 0.3 * Math.sin((g * Math.PI * 2) / 6 + Math.PI)]}
                ow={1.6}
              />
            </group>
          ))}
        </group>
        <Label part="drum" text="SHIFT DRUM" position={[1.3, -0.2, 0.3]} stem={14} />
      </group>
      <Part geometry={G.forkRod} color={C.steelDark} part="forks" position={[0, 1.0, 0.25]} />
      {[1, 2, 3, 4, 5].map((g) => (
        <group key={g} ref={(el) => (forks.current[g] = el)} position={[XS[g] + 0.3, 0, 0]}>
          <Part geometry={G.fork} color={C.steelDark} part="forks" position={[0, 1.2, 0.5]} rotation={[0.92, 0, 0]} ow={2} />
          <Part geometry={G.forkClaw} color={C.steelDark} part="forks" position={[0, 1.38, ZO]} ow={2} />
        </group>
      ))}
      <Label part="forks" text="SELECTOR FORKS" position={[XS[5] + 0.3, 1.2, 0.5]} stem={20} />

      {/* gear lever (outside the case) */}
      <Part geometry={G.shiftShaft} color={C.steelDark} part="pedal" position={[-3.25, 0.55, 0]} />
      <group ref={pedal} position={[-3.55, 0.55, 0]}>
        <Part geometry={G.pedalArm} color={C.charcoal} part="pedal" position={[0, -0.05, 0.62]} />
        <Part geometry={G.pedalPeg} color={C.rubber} part="pedal" position={[-0.18, -0.05, 1.22]} />
        <Label part="pedal" text="GEAR LEVER" position={[-0.1, 0.05, 1.2]} stem={18} />
      </group>

      {/* torque path through the selected pair */}
      {[1, 2, 3, 4, 5].map((g) => (
        <Flow key={g} points={torquePath(g)} color={FLOW.torque} speed={() => s.speeds.torque} active={() => s.gear === g && s.dogs[g] > 0.8} arrows={3} />
      ))}

      <ValueChip position={[0, 3.6, 0]} caption="GEAR" get={() => GEAR_NAMES[s.gear]} tone={() => (s.gear === 0 ? 'cool' : '')} stem={10} />
      <ValueChip
        position={[-2.95, 2.5, ZO + 0.3]}
        caption="ROAD SPEED"
        get={() => (s.gear ? `${Math.round(s.speed)} km/h` : 'NOT DRIVING')}
        stem={18}
      />
      <ValueChip position={[2.95, 2.5, ZI]} caption="FROM CLUTCH" get={() => `${fmt(Math.round(s.inRpm / 10) * 10)} rpm`} stem={14} />
      <ValueChip
        position={[0.9, 3.25, 1.1]}
        caption="RATIO"
        get={() => (s.gear ? `${GEARBOX.RATIOS[s.gear].toFixed(2)} : 1` : '—')}
        stem={10}
      />
    </Diorama>
  )
}
