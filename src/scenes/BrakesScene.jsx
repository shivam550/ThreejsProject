import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { cylX, cylY, ringX, gearX, box, rbox, tube } from '../three/geo'
import { makeToonMaterial } from '../three/toon'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { smoothstep } from '../sim/util'
import { useStore } from '../store'

const WY = 2.3 // axle height
const PHI = (125 * Math.PI) / 180 // caliper position around the disc
const CAL_R = 1.08
const CAL = [0.42, WY + CAL_R * Math.sin(PHI), CAL_R * Math.cos(PHI)]

const LINE_A = [
  [1.2, 6.08, -1.58],
  [1.6, 5.4, -1.98],
  [2.4, 3.6, -2.45],
  [2.8, 1.7, -2.65],
  [2.85, 0.95, -2.6],
]
const LINE_B = [
  [2.4, 0.95, -2.3],
  [1.9, 1.7, -1.7],
  [1.3, 2.9, -1.2],
  [0.8, 3.55, -0.95],
  [0.62, 3.62, -0.91],
]
const WIRE = [
  [0.98, 2.92, -0.11],
  [1.15, 3.35, -0.45],
  [1.6, 2.5, -1.4],
  [2.2, 1.3, -2.1],
  [2.45, 0.98, -2.28],
]
const DASHES = 6

function makeGeo() {
  const discHoles = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2
    return [1.1 * Math.cos(a), 1.1 * Math.sin(a), 0.035]
  })
  const windows = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2
    return [0.6 * Math.cos(a), 0.6 * Math.sin(a), 0.15]
  })
  return {
    tyre: new THREE.TorusGeometry(1.85, 0.42, 18, 72).rotateY(Math.PI / 2),
    tread: box(0.55, 0.08, 0.2),
    rim: ringX(1.36, 1.52, 0.52),
    rimLip: new THREE.TorusGeometry(1.45, 0.07, 8, 64).rotateY(Math.PI / 2),
    spoke: rbox(0.12, 1.12, 0.18, 0.04),
    hub: cylX(0.32, 0.8, 24),
    axle: cylX(0.1, 2.3, 12),
    disc: ringX(0.88, 1.32, 0.07, discHoles),
    carrier: ringX(0.3, 0.9, 0.06, windows),
    tone: gearX(0.68, 24, 0.05, 0.5, 0.08),
    forkLower: tube([[0.95, 2.1, 0.06], [0.95, 4.05, -0.64]], 0.3, false, 8),
    forkUpper: tube([[0.95, 3.95, -0.6], [0.95, 6.05, -1.32]], 0.22, false, 8),
    axleClamp: cylX(0.34, 0.42, 20),
    bridge: rbox(0.78, 0.22, 1.0, 0.06),
    calInner: rbox(0.22, 0.62, 1.0, 0.06),
    calEnd: rbox(0.24, 0.62, 0.22, 0.05),
    calPiston: cylX(0.13, 0.14, 18),
    banjo: cylX(0.08, 0.2, 10),
    pad: rbox(0.06, 0.42, 0.7, 0.02),
    backing: box(0.03, 0.46, 0.74),
    bar: cylX(0.11, 2.2, 16),
    grip: cylX(0.16, 0.8, 18),
    master: rbox(0.36, 0.3, 0.5, 0.06),
    reservoir: rbox(0.32, 0.26, 0.32, 0.06),
    blade: rbox(0.9, 0.08, 0.13, 0.04),
    lineA: tube(LINE_A, 0.055),
    lineB: tube(LINE_B, 0.055),
    wire: tube(WIRE, 0.03),
    abs: rbox(1.25, 0.8, 0.95, 0.1),
    absMotor: cylX(0.26, 0.55, 20),
    valve: cylY(0.11, 0.22, 14),
    led: rbox(0.16, 0.1, 0.16, 0.03),
    sensor: cylX(0.09, 0.36, 14),
    sensorBracket: box(0.18, 0.12, 0.3),
    road: rbox(3.4, 0.05, 9.4, 0.02),
    dash: box(0.14, 0.03, 0.72),
    puddle: new THREE.CircleGeometry(0.6, 20).rotateX(-Math.PI / 2),
    puff: new THREE.IcosahedronGeometry(0.3, 1),
  }
}

export default function BrakesScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.brakes
  const surface = useStore((st) => st.controls.brakes.surface)

  const wheel = useRef()
  const outerPad = useRef()
  const innerPad = useRef()
  const pistons = useRef()
  const blade = useRef()
  const dashes = useRef([])
  const puffs = useRef([])
  const valves = useRef([])
  const skidAmt = useRef(0)

  const puffMat = useMemo(() => {
    const m = makeToonMaterial(C.white, { opacity: 0.7 })
    m.depthWrite = false
    return m
  }, [])
  const puddleMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#9CC7E6', transparent: true, opacity: 0.5, depthWrite: false }),
    [],
  )

  const discGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => c.setRGB(1, 0.3, 0.05).multiplyScalar(Math.min(0.45, s.p * (s.w / 16.7) * 0.6))
  }, [s])
  const ledGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => (s.absActive > 0 ? c.setRGB(1, 0.55, 0.1) : useStore.getState().controls.brakes.abs ? c.setRGB(0.1, 0.5, 0.2) : c.setRGB(0, 0, 0))
  }, [s])

  useFrame((_, dt) => {
    wheel.current.rotation.x = s.wheelAngle

    const gap = 0.07 * (1 - smoothstep(0, 0.12, s.p))
    outerPad.current.position.x = 0.035 + 0.03 + gap
    innerPad.current.position.x = -(0.035 + 0.03 + gap)
    pistons.current.position.x = 0.21 + gap

    const lever = useStore.getState().controls.brakes.lever
    blade.current.rotation.y = -0.38 + lever * 0.32

    // road scrolls under the wheel
    for (let i = 0; i < DASHES; i++) {
      const d = dashes.current[i]
      if (!d) continue
      const span = 9
      let z = ((i * span) / DASHES - s.road) % span
      if (z < 0) z += span
      d.position.z = z - span / 2
    }

    // ABS solenoids twitch while modulating
    valves.current.forEach((v, i) => {
      if (v) v.position.y = 0.98 + (s.absMode === 1 ? (i ? 0.08 : -0.02) : 0) + (s.absActive > 0 ? Math.sin(performance.now() / 25 + i) * 0.015 : 0)
    })

    // tyre smoke while the wheel is locked and the bike is still sliding
    skidAmt.current += ((s.skid ? 1 : 0) - skidAmt.current) * Math.min(1, dt * 6)
    const t0 = performance.now() / 1000
    puffs.current.forEach((p, i) => {
      if (!p) return
      const life = (t0 * 1.4 + i / puffs.current.length) % 1
      p.position.set((i % 2 ? 0.15 : -0.15) + Math.sin(i * 7) * 0.1, 0.25 + life * 0.7, -0.4 - life * 2.4)
      p.scale.setScalar((0.35 + life * 1.1) * skidAmt.current + 1e-4)
    })
    puffMat.opacity = 0.6 * skidAmt.current
  })

  const wet = surface === 'wet'

  return (
    <Diorama
      props={[
        { type: 'cone', position: [-2.4, 0, 3.6] },
        { type: 'cone', position: [-2.4, 0, -3.6] },
        { type: 'grass', position: [-3.8, 0, 0.6] },
        { type: 'grass', position: [3.9, 0, 2.8] },
        { type: 'crate', position: [-3.6, 0, -2.2], rotation: 0.4 },
      ]}
    >
      {/* ── road */}
      <Part geometry={G.road} color={wet ? '#4F5560' : C.asphalt} position={[0, 0.03, 0]} outline={false} />
      {Array.from({ length: DASHES }, (_, i) => (
        <Part key={i} ref={(el) => (dashes.current[i] = el)} geometry={G.dash} color={C.white} position={[-1.25, 0.07, 0]} outline={false} />
      ))}
      {wet &&
        [
          [0.9, -2.6],
          [-0.6, 2.4],
          [0.5, 3.6],
          [-0.9, -0.9],
        ].map(([x, z], i) => <mesh key={i} geometry={G.puddle} material={puddleMat} position={[x, 0.065, z]} scale={[1 + (i % 2) * 0.5, 1, 0.7]} />)}

      {/* ── wheel: tyre, rim, disc, tone ring (all spin together) */}
      <group position={[0, WY, 0]}>
        <group ref={wheel}>
          <Part geometry={G.tyre} color={C.rubber} part="tyre" />
          {Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2
            return (
              <Part
                key={i}
                geometry={G.tread}
                color={C.charcoal}
                part="tyre"
                position={[0, 2.25 * Math.cos(a), 2.25 * Math.sin(a)]}
                rotation={[a, 0, 0]}
                outline={false}
              />
            )
          })}
          <Part geometry={G.rim} color={C.red} part="tyre" ow={2} />
          <Part geometry={G.rimLip} color={C.red} part="tyre" position={[0.26, 0, 0]} outline={false} />
          <Part geometry={G.rimLip} color={C.red} part="tyre" position={[-0.26, 0, 0]} outline={false} />
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2
            return (
              <Part key={i} geometry={G.spoke} color={C.red} part="tyre" position={[0, 0.88 * Math.cos(a), 0.88 * Math.sin(a)]} rotation={[a, 0, 0]} />
            )
          })}
          <Part geometry={G.hub} color={C.steel} part="tyre" />
          <Part geometry={G.disc} color={C.steel} part="disc" position={[0.42, 0, 0]} glow={discGlow} />
          <Part geometry={G.carrier} color={C.steelDark} part="disc" position={[0.42, 0, 0]} ow={2} />
          <Part geometry={G.tone} color={C.mustard} part="tonering" position={[0.56, 0, 0]} ow={2} />
        </group>
        <Part geometry={G.axle} color={C.steelDark} part="tyre" />
        <Label part="disc" text="DISC" position={[0.45, -1.05, 0.75]} stem={12} />
        <Label part="tonering" text="TONE RING" position={[0.6, -0.55, 0.3]} stem={14} />
        <Label part="tyre" text="TYRE" position={[0.2, -2.0, 1.0]} stem={12} />
      </group>

      {/* ── fork leg */}
      <Part geometry={G.forkLower} color={C.charcoal} />
      <Part geometry={G.forkUpper} color={C.mustard} />
      <Part geometry={G.axleClamp} color={C.charcoal} position={[0.95, WY, 0]} />

      {/* ── caliper (local: X = axle, Y = radial, Z = tangential) */}
      <group position={CAL} rotation={[Math.PI / 2 - PHI, 0, 0]}>
        <Part geometry={G.bridge} color={C.red} part="caliper" position={[0, 0.38, 0]} />
        <Part geometry={G.calInner} color={C.red} part="caliper" position={[-0.2, 0, 0]} />
        <Part geometry={G.calEnd} color={C.red} part="caliper" position={[0.22, 0, 0.4]} />
        <Part geometry={G.calEnd} color={C.red} part="caliper" position={[0.22, 0, -0.4]} />
        <Part geometry={G.banjo} color={C.steel} part="caliper" position={[0.2, 0.52, 0]} ow={2} />
        <group ref={pistons}>
          <Part geometry={G.calPiston} color={C.white} part="caliper" position={[0, 0, 0.16]} ow={2} />
          <Part geometry={G.calPiston} color={C.white} part="caliper" position={[0, 0, -0.16]} ow={2} />
        </group>
        <group ref={outerPad}>
          <Part geometry={G.pad} color={C.brown} part="pads" />
          <Part geometry={G.backing} color={C.steelDark} part="pads" position={[0.045, 0, 0]} ow={2} />
        </group>
        <group ref={innerPad}>
          <Part geometry={G.pad} color={C.brown} part="pads" />
          <Part geometry={G.backing} color={C.steelDark} part="pads" position={[-0.045, 0, 0]} ow={2} />
        </group>
        <Label part="caliper" text="CALIPER" position={[0.3, 0.5, -0.3]} stem={34} />
        <Label part="pads" text="PADS" position={[0.12, -0.2, 0.3]} stem={10} />
      </group>

      {/* ── handlebar: lever + master cylinder */}
      <group position={[0, 6.15, -1.35]}>
        <Part geometry={G.bar} color={C.steel} part="master" position={[1.45, 0, 0]} />
        <Part geometry={G.grip} color={C.rubber} part="master" position={[2.25, 0, 0]} />
        <Part geometry={G.master} color={C.charcoal} part="master" position={[1.2, 0.08, 0.1]} />
        <Part geometry={G.reservoir} color={C.sky} part="master" position={[1.2, 0.36, -0.05]} />
        <group ref={blade} position={[1.38, -0.04, 0.34]}>
          <Part geometry={G.blade} color={C.steel} part="master" position={[0.45, 0, 0]} />
        </group>
        <Label part="master" text="MASTER CYL." position={[1.2, 0.5, 0]} stem={22} />
      </group>

      {/* ── hydraulics, ABS and sensor */}
      <Part geometry={G.lineA} color={C.blue} part="line" ow={2} />
      <Part geometry={G.lineB} color={C.blue} part="line" ow={2} />
      <Part geometry={G.wire} color={C.purple} part="sensor" ow={1.6} />
      <group position={[2.7, 0.45, -2.5]}>
        <Part geometry={G.abs} color={C.teal} part="abs" />
        <Part geometry={G.absMotor} color={C.charcoal} part="abs" position={[0.85, 0, 0]} />
        {[0, 1].map((i) => (
          <Part key={i} ref={(el) => (valves.current[i] = el)} geometry={G.valve} color={C.mustard} part="abs" position={[-0.25 + i * 0.4, 0.98, 0.2]} />
        ))}
        <Part geometry={G.led} color={C.charcoal} part="abs" position={[0.3, 0.42, -0.25]} glow={ledGlow} ow={2} />
        <Label part="abs" text="ABS UNIT" position={[-0.4, 0.5, 0.45]} stem={28} />
      </group>
      <Part geometry={G.sensor} color={C.purple} part="sensor" position={[0.8, 2.91, -0.11]} />
      <Part geometry={G.sensorBracket} color={C.charcoal} part="sensor" position={[0.95, 2.91, -0.11]} />
      <Label part="sensor" text="WHEEL SENSOR" position={[1.4, 3.3, -0.43]} stem={12} />
      <Label part="line" text="BRAKE LINE" position={[2.4, 3.6, -2.45]} stem={20} />

      {/* ── flows */}
      <Flow points={LINE_A} color={FLOW.fluid} speed={() => s.speeds.fluid} arrows={3} />
      <Flow points={LINE_B} color={FLOW.fluid} speed={() => s.speeds.fluid} arrows={3} />
      <Flow points={WIRE} color={FLOW.signal} speed={() => s.speeds.signal} arrows={2} width={3} dash={0.12} gap={0.12} />
      <Flow
        points={[[0.95, CAL[1] + 0.05, CAL[2] - 0.05], [0.62, CAL[1], CAL[2]], [0.48, CAL[1], CAL[2]]]}
        color={FLOW.force}
        speed={() => s.speeds.clamp}
        active={() => s.p > 0.03}
        arrows={1}
        width={5}
        arrowScale={1.4}
      />

      {/* ── tyre smoke */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} ref={(el) => (puffs.current[i] = el)} geometry={G.puff} material={puffMat} renderOrder={8} />
      ))}

      {/* ── live values */}
      <ValueChip position={[0, 4.75, 1.2]} caption="SPEED" get={() => `${Math.round(s.v * 3.6)} km/h`} stem={14} />
      <ValueChip
        position={[-0.3, 0.6, 2.4]}
        caption="WHEEL"
        get={() => (s.skid ? 'LOCKED!' : s.stopped ? 'STOPPED' : `${Math.round(s.slip * 100)}% slip`)}
        tone={() => (s.skid ? 'hot' : s.slip > 0.15 ? 'warn' : '')}
        stem={12}
      />
      <ValueChip position={[1.6, 5.3, -1.95]} caption="PRESSURE" get={() => `${Math.round(s.p * 100)} bar`} stem={12} />
      <ValueChip
        position={[2.7, 1.5, -2.5]}
        caption="ABS"
        get={() => (!useStore.getState().controls.brakes.abs ? 'OFF' : s.absActive > 0 ? 'PULSING' : 'READY')}
        tone={() => (s.absActive > 0 ? 'hot' : !useStore.getState().controls.brakes.abs ? 'warn' : 'cool')}
        stem={30}
      />
    </Diorama>
  )
}
