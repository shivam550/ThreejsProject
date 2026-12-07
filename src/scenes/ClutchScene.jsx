import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { cylX, ringX, gearX, box, rbox, tube, springY } from '../three/geo'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { clutchState, plateLayout, STACK, THICK } from '../sim/clutch'
import { fmt } from '../sim/util'

const AY = 2.2 // clutch axis height
const TABS = 8

/** Ring plate (axis X) whose outer or inner edge carries tabs/teeth. */
function tabbedRingX(ri, ro, depth, { outerTab = 0, innerTooth = 0, count = 8, width = 0.2 }) {
  const N = 256
  const inWindow = (a) => {
    const step = (Math.PI * 2) / count
    const m = ((a % step) + step) % step
    return Math.abs(m - step / 2) < (width * step) / 2
  }
  const outer = []
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2
    const r = outerTab && inWindow(a) ? ro + outerTab : ro
    outer.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)))
  }
  const shape = new THREE.Shape(outer)
  const hole = []
  for (let i = N - 1; i >= 0; i--) {
    const a = (i / N) * Math.PI * 2
    const r = innerTooth && inWindow(a) ? ri - innerTooth : ri
    hole.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)))
  }
  shape.holes.push(new THREE.Path(hole))
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 })
  g.translate(0, 0, -depth / 2)
  g.rotateY(Math.PI / 2)
  return g
}

const CABLE = [
  [-2.25, 4.5, 2.35],
  [-2.55, 4.05, 2.7],
  [-3.3, 3.55, 1.9],
  [-3.65, 3.1, 0.7],
  [-3.62, 2.92, 0.1],
]

function makeGeo() {
  const spring = springY(0.1, 5, 1, 0.022)
  spring.rotateZ(-Math.PI / 2) // run along +X
  return {
    friction: tabbedRingX(0.72, 1.3, THICK.F, { outerTab: 0.15, count: TABS, width: 0.42 }),
    steel: tabbedRingX(0.6, 1.24, THICK.S, { innerTooth: 0.07, count: 16, width: 0.45 }),
    basketBack: ringX(0.35, 1.6, 0.1),
    basketGear: gearX(1.5, 40, 0.16, 0.42, 0.11),
    finger: box(1.6, 0.13, 0.22),
    rim: ringX(1.42, 1.62, 0.08),
    hub: cylX(0.5, 1.45, 32),
    spline: box(1.4, 0.06, 0.07),
    pressure: ringX(0.18, 1.1, 0.14, [
      [0.68, 0, 0.11],
      [-0.68, 0, 0.11],
      [0, 0.68, 0.11],
      [0, -0.68, 0.11],
    ]),
    lifter: cylX(0.24, 0.2, 24),
    spring,
    bolt: cylX(0.15, 0.07, 6),
    shaft: cylX(0.19, 3.9, 24),
    gbGear: gearX(0.7, 22, 0.3, 0.19, 0.1),
    sprocket: gearX(0.56, 15, 0.12, 0.19, 0.12),
    pushrod: cylX(0.055, 3.4, 10),
    crankGear: gearX(0.9, 24, 0.16, 0.18, 0.11),
    crankStub: cylX(0.18, 1.3, 20),
    crankWeb: cylX(0.55, 0.16, 32),
    armPivot: cylX(0.12, 0.24, 16),
    arm: box(0.1, 0.75, 0.14),
    bar: cylX(0.11, 2.3, 18),
    grip: cylX(0.17, 0.95, 20),
    perch: rbox(0.3, 0.22, 0.42, 0.05),
    blade: rbox(0.95, 0.09, 0.14, 0.04),
    cable: tube(CABLE, 0.045),
    caseBit: rbox(0.6, 0.5, 0.8, 0.08),
  }
}

export default function ClutchScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.clutch

  const basket = useRef()
  const crankGear = useRef()
  const hubSpin = useRef()
  const plateRefs = useRef([])
  const pressure = useRef()
  const springsRef = useRef([])
  const bolts = useRef()
  const pushrod = useRef()
  const arm = useRef()
  const blade = useRef()

  const heatGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => c.setRGB(1, 0.35, 0.05).multiplyScalar(s.heat * 0.7)
  }, [s])

  useFrame(() => {
    basket.current.rotation.x = s.basketAngle
    crankGear.current.rotation.x = s.crankAngle
    hubSpin.current.rotation.x = s.hubAngle

    const { plates, pressureX: xp, boltX } = plateLayout(s)
    plates.forEach((pl, i) => {
      const p = plateRefs.current[i]
      if (!p) return
      p.position.x = pl.x
      p.rotation.x = pl.type === 'F' ? s.basketAngle : s.hubAngle
    })
    pressure.current.position.x = xp
    pressure.current.rotation.x = s.hubAngle
    bolts.current.position.x = boltX
    bolts.current.rotation.x = s.hubAngle
    const len = boltX - 0.04 - (xp + 0.07)
    springsRef.current.forEach((sp) => sp && (sp.scale.x = len))
    springsRef.current.forEach((sp) => sp && (sp.position.x = xp + 0.07))

    pushrod.current.position.x = xp - 0.08 - 1.7
    arm.current.rotation.z = -0.15 - s.L * 0.45
    blade.current.rotation.y = 0.42 - s.L * 0.36
  })

  return (
    <Diorama
      props={[
        { type: 'tyres', position: [3.6, 0, 3.4] },
        { type: 'can', position: [-3.9, 0, -3.6], rotation: 2.2 },
        { type: 'cone', position: [3.8, 0, -3.8] },
        { type: 'bolts', position: [1.6, 0, 3.6] },
        { type: 'grass', position: [-3.9, 0, 3.8] },
      ]}
    >
      {/* ── primary drive: crank gear (engine side) */}
      <group position={[-1.12, 1.0, 2.08]}>
        <group ref={crankGear}>
          <Part geometry={G.crankGear} color={C.mustard} part="primary" />
          <Part geometry={G.crankWeb} color={C.steelDark} part="primary" position={[-0.45, 0, 0]} />
          <Part geometry={G.crankStub} color={C.steel} part="primary" position={[-0.2, 0, 0]} />
        </group>
        <Label part="primary" text="PRIMARY GEAR" position={[0.1, -0.6, 0.7]} stem={12} />
      </group>

      {/* ── clutch basket (engine speed) */}
      <group position={[0, AY, 0]}>
        <group ref={basket}>
          <Part geometry={G.basketGear} color={C.mustard} part="primary" position={[-1.12, 0, 0]} />
          <Part geometry={G.basketBack} color={C.steelDark} part="basket" position={[-0.99, 0, 0]} />
          {Array.from({ length: TABS }, (_, i) => {
            const a = (i / TABS) * Math.PI * 2
            return (
              <Part
                key={i}
                geometry={G.finger}
                color={C.steelDark}
                part="basket"
                position={[-0.15, 1.52 * Math.cos(a), 1.52 * Math.sin(a)]}
                rotation={[a, 0, 0]}
              />
            )
          })}
          <Part geometry={G.rim} color={C.steelDark} part="basket" position={[0.62, 0, 0]} ow={2} />
        </group>

        {/* plates: friction (basket speed) / steel (hub speed) */}
        {STACK.map((t, i) => (
          <Part
            key={i}
            ref={(el) => (plateRefs.current[i] = el)}
            geometry={t === 'F' ? G.friction : G.steel}
            color={t === 'F' ? C.tan : C.steel}
            part={t === 'F' ? 'friction' : 'steel'}
            glow={t === 'F' ? heatGlow : undefined}
            ow={2.2}
          />
        ))}

        {/* hub, shaft, gearbox gear and sprocket (output speed) */}
        <group ref={hubSpin}>
          <Part geometry={G.hub} color={C.teal} part="hub" position={[-0.2, 0, 0]} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2
            return (
              <Part
                key={i}
                geometry={G.spline}
                color={C.teal}
                part="hub"
                position={[-0.2, 0.52 * Math.cos(a), 0.52 * Math.sin(a)]}
                rotation={[a, 0, 0]}
                outline={false}
              />
            )
          })}
          <Part geometry={G.shaft} color={C.steel} part="hub" position={[-1.35, 0, 0]} />
          <Part geometry={G.gbGear} color={C.teal} part="hub" position={[-2.0, 0, 0]} />
          <Part geometry={G.sprocket} color={C.charcoal} part="hub" position={[-2.78, 0, 0]} />
        </group>

        {/* pressure plate + springs + bolts */}
        <group ref={pressure}>
          <Part geometry={G.pressure} color={C.blue} part="pressure" />
          <Part geometry={G.lifter} color={C.blue} part="pressure" position={[0.12, 0, 0]} />
        </group>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4
          return (
            <SpinWith key={i} get={() => s.hubAngle}>
              <Part
                ref={(el) => (springsRef.current[i] = el)}
                geometry={G.spring}
                color={C.red}
                part="springs"
                position={[0, 0.68 * Math.cos(a), 0.68 * Math.sin(a)]}
                ow={1.6}
              />
            </SpinWith>
          )
        })}
        <group ref={bolts}>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + Math.PI / 4
            return (
              <Part
                key={i}
                geometry={G.bolt}
                color={C.steel}
                part="springs"
                position={[0, 0.68 * Math.cos(a), 0.68 * Math.sin(a)]}
                ow={2}
              />
            )
          })}
        </group>

        {/* pushrod through the hollow shaft */}
        <Part ref={pushrod} geometry={G.pushrod} color={C.charcoal} part="pushrod" />

        <Label part="basket" text="BASKET" position={[-0.4, 1.66, 0.25]} stem={30} />
        <Label part="friction" text="FRICTION PLATES" position={[-0.3, 1.2, 0.75]} stem={64} />
        <Label part="steel" text="STEEL PLATES" position={[-0.45, -0.9, 0.5]} stem={10} />
        <Label part="hub" text="INNER HUB" position={[-2.0, 0.6, 0.4]} stem={20} />
        <Label part="pressure" text="PRESSURE PLATE" position={[0.15, -0.9, -0.5]} stem={14} />
        <Label part="springs" text="SPRINGS" position={[1.25, 0.5, -0.5]} stem={30} />
      </group>

      {/* ── release arm, cable and lever */}
      <group position={[-3.62, AY, 0]}>
        <Part geometry={G.armPivot} color={C.steelDark} part="pushrod" />
        <group ref={arm}>
          <Part geometry={G.arm} color={C.charcoal} part="pushrod" position={[0, 0.36, 0]} />
        </group>
        <Part geometry={G.caseBit} color={C.steel} part="pushrod" position={[0.15, -0.55, 0]} />
        <Label part="pushrod" text="PUSHROD" position={[0, -0.25, 0.4]} stem={16} />
      </group>
      <Part geometry={G.cable} color={C.charcoal} part="lever" ow={2} />
      <group position={[-2.4, 4.5, 2.3]}>
        <Part geometry={G.bar} color={C.steel} part="lever" position={[0.25, 0, 0]} />
        <Part geometry={G.grip} color={C.rubber} part="lever" position={[-0.95, 0, 0]} />
        <Part geometry={G.perch} color={C.charcoal} part="lever" position={[0.1, 0, 0.12]} />
        <group ref={blade} position={[0.1, -0.02, 0.3]}>
          <Part geometry={G.blade} color={C.steel} part="lever" position={[-0.5, 0, 0]} />
        </group>
        <Label part="lever" text="CLUTCH LEVER" position={[-0.6, 0.2, 0.4]} stem={24} />
      </group>

      {/* ── flows */}
      <Flow
        points={[[-1.9, 1.0, 2.08], [-1.3, 1.05, 2.0], [-1.25, 1.55, 1.25], [-1.2, 2.05, 0.65], [-1.0, 2.75, -0.1]]}
        color={FLOW.torque}
        speed={() => s.speeds.primary}
        arrows={2}
      />
      <Flow
        points={[[-0.95, 3.72, 0.25], [-0.45, 3.5, 0.3], [-0.25, 3.0, 0.3], [-0.35, 2.75, 0.25]]}
        color={FLOW.torque}
        speed={() => s.speeds.plates}
        arrows={2}
      />
      <Flow
        points={[[-0.7, 2.55, 0.25], [-1.5, 2.48, 0.22], [-2.78, 2.5, 0.2], [-2.78, 2.9, 0], [-2.78, 2.9, -1.2], [-2.78, 2.9, -2.6]]}
        color={FLOW.torque}
        speed={() => s.speeds.output}
        arrows={3}
      />
      <Flow points={CABLE.slice().reverse()} color={FLOW.cable} speed={() => s.speeds.cable} width={3} arrows={2} />

      {/* ── live values */}
      <ValueChip position={[-1.95, 1.0, 2.08]} caption="ENGINE" get={() => `${fmt(Math.round(s.engineRpm / 10) * 10)} rpm`} stem={26} />
      <ValueChip
        position={[0.3, 4.3, -0.9]}
        caption="CLUTCH"
        get={() => clutchState(s)}
        tone={() => (s.e < 0.03 ? 'cool' : s.e < 0.97 ? 'warn' : '')}
        stem={12}
      />
      <ValueChip
        position={[1.9, 3.5, -1.5]}
        caption="SLIP"
        get={() => `${Math.round(s.slip * 100)}%`}
        tone={() => (s.heat > 0.45 ? 'hot' : s.slip > 0.05 ? 'warn' : '')}
        stem={10}
      />
      <ValueChip position={[-2.78, 3.0, -2.4]} caption="TO GEARBOX" get={() => `${fmt(Math.round(s.outRpm / 10) * 10)} rpm`} stem={14} />
    </Diorama>
  )
}

/** Wrapper that spins its children about X with a value read each frame. */
function SpinWith({ get, children }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.rotation.x = get()
  })
  return <group ref={ref}>{children}</group>
}
