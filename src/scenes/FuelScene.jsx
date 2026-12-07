import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { annulusSectorY, cylX, cylY, cylZ, rbox, box, tube } from '../three/geo'
import { makeToonMaterial } from '../three/toon'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { afrLabel } from '../sim/fuel'
import { fmt } from '../sim/util'

const AY = 2.4 // intake axis height
const D = Math.PI / 180
const INJ = [-0.75, AY + 0.95, 0] // injector body
const INJ_TIP = new THREE.Vector3(-0.55, AY + 0.3, 0)
const SPRAY_DIR = new THREE.Vector3(0.55, -0.3, 0).normalize()

const RUNNER = [
  [-1.35, AY, 0],
  [-0.6, AY, 0],
  [0.1, AY - 0.15, 0],
  [0.55, AY - 0.45, 0],
]
const HEADER = [
  [1.85, AY - 0.45, 0.1],
  [2.6, AY - 0.4, 0.3],
  [3.2, AY - 1.2, 0.8],
  [3.4, 0.7, 1.6],
  [3.4, 0.55, 3.0],
]
const FUEL_LINE = [
  [-1.0, 4.1, -1.1],
  [-1.0, 4.4, -0.3],
  [-0.9, AY + 1.6, 0],
  [-0.78, AY + 1.25, 0],
]
const WIRES = {
  tps: [[-1.95, AY + 0.45, 0.4], [-2.2, 1.5, 1.2], [-1.3, 0.5, 2.1]],
  map: [[-0.2, AY + 0.35, 0.3], [-0.4, 1.6, 1.4], [-1.0, 0.55, 2.0]],
  inj: [[-0.95, AY + 1.3, 0.15], [-0.9, 2.2, 1.3], [-0.85, 0.6, 2.0]],
  o2: [[3.25, 1.25, 0.95], [2.0, 0.4, 2.0], [-0.4, 0.45, 2.3]],
}
const ECU = [-0.95, 0.45, 2.3]

function makeGeo() {
  return {
    airbox: rbox(1.3, 1.25, 1.25, 0.16),
    airboxLid: rbox(1.4, 0.14, 1.35, 0.05),
    snorkel: cylX(0.22, 0.5, 16),
    // throttle body along X, cut open so the butterfly shows
    tbCut: annulusSectorY(0.3, 0.38, -45 * D, 135 * D, 0.9).rotateZ(-Math.PI / 2),
    tbRing: cylX(0.42, 0.08, 24),
    butterfly: cylY(0.29, 0.03, 24),
    tbShaft: cylZ(0.035, 0.85, 8),
    pulley: cylZ(0.2, 0.08, 20),
    tps: rbox(0.22, 0.32, 0.12, 0.04),
    runner: tube(RUNNER, 0.24),
    map: rbox(0.25, 0.18, 0.25, 0.05),
    injBody: cylY(0.1, 0.7, 14),
    injTip: cylY(0.05, 0.16, 10, 0.03),
    injPlug: rbox(0.22, 0.18, 0.16, 0.04),
    rail: cylZ(0.08, 0.7, 12),
    head: rbox(1.2, 1.1, 1.3, 0.12),
    cylinder: cylY(0.55, 1.2, 28),
    fin: cylY(0.7, 0.06, 28),
    header: tube(HEADER, 0.16),
    o2: cylY(0.07, 0.4, 10),
    tank: rbox(2.3, 1.0, 1.4, 0.4),
    tankCap: cylY(0.22, 0.1, 18),
    pump: cylY(0.18, 0.55, 16),
    fuelLine: tube(FUEL_LINE, 0.05),
    ecu: rbox(1.0, 0.25, 0.75, 0.06),
    wire: (pts) => tube(pts, 0.03, false, 24),
    bar: cylX(0.08, 1.4, 12),
    grip: cylX(0.13, 0.6, 18),
    gripMark: box(0.4, 0.04, 0.05),
    cable: tube([[-2.6, 4.45, 1.5], [-2.4, 4.0, 1.2], [-2.0, 3.2, 0.5], [-1.95, AY, 0.47]], 0.035),
    spray: new THREE.ConeGeometry(0.2, 0.75, 18, 1, true).translate(0, -0.375, 0),
    drop: new THREE.SphereGeometry(0.04, 6, 5),
  }
}

export default function FuelScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.fuel
  const wires = useMemo(() => Object.fromEntries(Object.entries(WIRES).map(([k, p]) => [k, G.wire(p)])), [G])

  const butterfly = useRef()
  const pulley = useRef()
  const grip = useRef()
  const spray = useRef()
  const drops = useRef([])
  const ledGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => (s.spraying ? c.setRGB(1, 0.75, 0.2) : c.setRGB(0, 0, 0))
  }, [s])
  const sprayMat = useMemo(() => {
    const m = makeToonMaterial(C.mustard, { opacity: 0.55 })
    m.side = THREE.DoubleSide
    m.depthWrite = false
    return m
  }, [])
  const dropMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#F2B632' }), [])
  const sprayQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), SPRAY_DIR), [])

  useFrame(({ clock }) => {
    const open = s.thr
    butterfly.current.rotation.z = Math.PI / 2 - open * (Math.PI / 2) * 0.92
    pulley.current.rotation.z = -open * 1.4
    grip.current.rotation.x = -open * 1.2
    const on = s.spraying
    spray.current.visible = on
    spray.current.scale.set(1, 0.85 + Math.random() * 0.3, 1)
    const t = clock.elapsedTime
    drops.current.forEach((d, i) => {
      if (!d) return
      const life = (t * 2.4 + i / drops.current.length) % 1
      d.visible = on
      d.position
        .copy(INJ_TIP)
        .addScaledVector(SPRAY_DIR, life * 0.9)
        .add(new THREE.Vector3(0, Math.sin(i * 12.9) * 0.14 * life, Math.cos(i * 7.7) * 0.14 * life))
    })
  })

  return (
    <Diorama
      props={[
        { type: 'can', position: [3.7, 0, -3.7], rotation: 0.6 },
        { type: 'cone', position: [-3.8, 0, -3.7] },
        { type: 'grass', position: [3.8, 0, 3.8] },
      ]}
    >
      {/* airbox */}
      <Part geometry={G.airbox} color={C.sky} part="airbox" position={[-3.05, AY, 0]} />
      <Part geometry={G.airboxLid} color={C.charcoal} part="airbox" position={[-3.05, AY + 0.68, 0]} />
      <Part geometry={G.snorkel} color={C.charcoal} part="airbox" position={[-3.85, AY - 0.3, 0]} />
      <Label part="airbox" text="AIRBOX" position={[-3.05, AY + 0.75, 0]} stem={18} />

      {/* throttle body (cutaway) */}
      <group position={[-2.4, AY, 0]}>
        <Part geometry={G.tbCut} color={C.steel} part="throttle" />
        <Part geometry={G.tbRing} color={C.steel} part="throttle" position={[0.05, 0, 0]} ow={2} />
        <Part geometry={G.tbRing} color={C.steel} part="throttle" position={[0.85, 0, 0]} ow={2} />
        <group position={[0.45, 0, 0]}>
          <group ref={butterfly}>
            <Part geometry={G.butterfly} color={C.mustard} part="throttle" ow={2} />
          </group>
          <Part geometry={G.tbShaft} color={C.steelDark} part="throttle" ow={1.6} />
          <group ref={pulley} position={[0, 0, 0.45]}>
            <Part geometry={G.pulley} color={C.charcoal} part="throttle" />
          </group>
          <Part geometry={G.tps} color={C.purple} part="sensors" position={[0, 0, -0.47]} />
        </group>
        <Label part="throttle" text="THROTTLE BODY" position={[0.45, 0.42, 0]} stem={26} />
      </group>

      {/* runner, MAP sensor, injector */}
      <Part geometry={G.runner} color={C.steelDark} part="throttle" />
      <Part geometry={G.map} color={C.purple} part="sensors" position={[-0.2, AY + 0.27, 0.15]} />
      <Label part="sensors" text="TPS + MAP" position={[-0.2, AY + 0.36, 0.2]} stem={42} />
      <group position={INJ} rotation={[0, 0, 0.6]}>
        <Part geometry={G.injBody} color={C.red} part="injector" />
        <Part geometry={G.injTip} color={C.steel} part="injector" position={[0, -0.42, 0]} ow={1.6} />
        <Part geometry={G.injPlug} color={C.charcoal} part="injector" position={[0, 0.38, 0]} glow={ledGlow} ow={2} />
      </group>
      <Part geometry={G.rail} color={C.steelDark} part="tank" position={[-0.92, AY + 1.35, 0]} ow={2} />
      <group position={INJ_TIP.toArray()} quaternion={sprayQ}>
        <mesh ref={spray} geometry={G.spray} material={sprayMat} renderOrder={6} />
      </group>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} ref={(el) => (drops.current[i] = el)} geometry={G.drop} material={dropMat} renderOrder={7} />
      ))}
      <Label part="injector" text="INJECTOR" position={[-1.0, AY + 1.35, 0.1]} stem={16} />

      {/* engine head + cylinder */}
      <Part geometry={G.head} color={C.steelDark} position={[1.15, AY - 0.45, 0]} />
      <Part geometry={G.cylinder} color={C.steel} position={[1.15, 0.95, 0]} />
      {[0.55, 0.8, 1.05, 1.3].map((y) => (
        <Part key={y} geometry={G.fin} color={C.steel} position={[1.15, y, 0]} ow={2} />
      ))}

      {/* exhaust + O2 sensor */}
      <Part geometry={G.header} color={C.copper} />
      <Part geometry={G.o2} color={C.copper} part="o2" position={[3.25, 1.1, 0.95]} rotation={[0, 0, -0.5]} ow={2} />
      <Label part="o2" text="O₂ SENSOR" position={[3.3, 1.3, 0.95]} stem={22} />

      {/* fuel tank + pump */}
      <Part geometry={G.tank} color={C.red} part="tank" position={[-1.0, 4.45, -1.35]} />
      <Part geometry={G.tankCap} color={C.steel} part="tank" position={[-1.3, 5.0, -1.35]} />
      <Part geometry={G.pump} color={C.charcoal} part="tank" position={[-1.0, 3.95, -1.1]} />
      <Part geometry={G.fuelLine} color={C.charcoal} part="tank" ow={1.6} />
      <Label part="tank" text="TANK & PUMP" position={[-0.2, 5.0, -1.3]} stem={14} />

      {/* ECU + wiring */}
      <Part geometry={G.ecu} color={C.charcoal} part="ecu" position={ECU} />
      {Object.entries(wires).map(([k, g]) => (
        <Part key={k} geometry={g} color={C.purple} part={k === 'inj' ? 'injector' : k === 'o2' ? 'o2' : 'sensors'} ow={1.4} />
      ))}
      <Label part="ecu" text="ECU" position={[ECU[0], ECU[1] + 0.15, ECU[2]]} stem={14} />

      {/* throttle grip */}
      <group position={[-2.75, 4.45, 1.5]}>
        <Part geometry={G.bar} color={C.steel} part="grip" position={[0.8, 0, 0]} />
        <group ref={grip}>
          <Part geometry={G.grip} color={C.rubber} part="grip" />
          <Part geometry={G.gripMark} color={C.white} part="grip" position={[0, 0.13, 0]} outline={false} />
        </group>
        <Label part="grip" text="THROTTLE GRIP" position={[-0.1, 0.15, 0]} stem={16} />
      </group>
      <Part geometry={G.cable} color={C.charcoal} part="grip" ow={1.4} />

      {/* flows */}
      <Flow points={[[-3.9, AY - 0.3, 0], [-3.05, AY, 0], [-2.4, AY, 0], ...RUNNER.slice(1), [0.95, AY - 0.75, 0]]} color="#7CC4E8" speed={() => s.speeds.air} arrows={4} />
      <Flow points={[[-1.0, 3.7, -1.1], ...FUEL_LINE, [-0.62, AY + 0.55, 0]]} color={FLOW.fuel} speed={() => s.speeds.fuel} arrows={2} width={3} />
      <Flow points={[[1.5, AY - 0.45, 0.1], ...HEADER.slice(1)]} color={FLOW.exhaust} speed={() => s.speeds.exhaust} arrows={3} />
      {Object.entries(WIRES).map(([k, p]) => (
        <Flow
          key={k}
          points={k === 'inj' ? p.slice().reverse() : p}
          color={FLOW.signal}
          speed={() => s.speeds.signal}
          arrows={1}
          width={2.5}
          dash={0.1}
          gap={0.12}
          arrowScale={0.7}
        />
      ))}

      <ValueChip
        position={[0.4, AY + 1.6, 0.6]}
        caption="AIR : FUEL"
        get={() => `${s.afr.toFixed(1)} · ${afrLabel(s.afr)}`}
        tone={() => (afrLabel(s.afr) === 'LEAN' ? 'hot' : afrLabel(s.afr) === 'RICH' ? 'warn' : 'cool')}
        stem={10}
      />
      <ValueChip position={[-0.2, 1.3, 1.2]} caption="PULSE" get={() => `${s.pw.toFixed(1)} ms`} stem={10} />
      <ValueChip position={[1.15, 0.1, 0.9]} caption="ENGINE" get={() => (s.rpm > 50 ? `${fmt(Math.round(s.rpm / 10) * 10)} rpm` : 'STALLED')} tone={() => (s.rpm < 50 ? 'hot' : '')} stem={10} />
      <ValueChip position={[-1.95, 4.0, -1.2]} caption="FUEL PRESSURE" get={() => `${s.press.toFixed(1)} bar`} tone={() => (s.press < 1.5 ? 'hot' : '')} stem={10} />
    </Diorama>
  )
}
