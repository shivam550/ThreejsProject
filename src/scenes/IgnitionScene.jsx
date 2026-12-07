import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { cylX, cylY, ringX, rbox, box, tube } from '../three/geo'
import { C } from '../theme'
import { sims } from '../sim'
import { fmt } from '../sim/util'
import { useStore } from '../store'

const RX = 1.05 // rotor/stator face (axis X)
const RY = 1.35 // crank height
const PLUG_Y = 3.55

const W = {
  charge1: [[RX + 0.2, RY - 0.6, 0.6], [1.9, 0.5, 1.0], [2.2, 0.45, -1.3]],
  charge2: [[2.15, 0.5, -1.3], [2.45, 0.4, 1.0], [0.7, 0.45, 2.75], [-0.55, 0.92, 2.55]],
  supply: [[-1.25, 0.92, 2.45], [-1.9, 0.9, 2.0], [-2.25, 0.35, 1.6]],
  coil: [[-2.2, 0.85, 1.4], [-1.6, 2.8, 1.1], [-0.35, 4.25, 0.3]],
  trigger: [[RX + 0.15, RY + 1.2, 0.05], [0.2, 3.3, 1.4], [-1.9, 0.9, 1.7]],
  kill: [[-2.65, 3.75, 2.3], [-2.9, 2.0, 2.0], [-2.6, 0.75, 1.6]],
  lamp: [[-0.6, 0.95, 2.6], [0.6, 1.1, 3.0], [1.65, 1.75, 2.65]],
  hv: [[0, 4.05, 0.12], [0.05, 3.85, 0.15], [0, PLUG_Y + 0.42, 0.05]],
}

function makeGeo() {
  return {
    crankcase: rbox(1.7, 1.5, 1.7, 0.18),
    cylinder: cylY(0.5, 1.3, 26),
    fin: cylY(0.68, 0.06, 26),
    head: rbox(1.15, 0.6, 1.15, 0.12),
    plugBody: cylY(0.09, 0.4, 12),
    plugHex: cylY(0.15, 0.14, 6),
    plugIns: cylY(0.065, 0.35, 12),
    cap: cylY(0.12, 0.35, 14),
    coil: cylY(0.24, 0.7, 20),
    coilBand: cylY(0.26, 0.08, 20),
    rotor: ringX(0.82, 1.0, 0.45),
    rotorBack: cylX(1.0, 0.08, 36),
    magnet: box(0.4, 0.12, 0.2),
    reluctor: box(0.3, 0.1, 0.16),
    statorCore: cylX(0.28, 0.42, 20),
    pole: box(0.38, 0.42, 0.12),
    winding: box(0.34, 0.22, 0.18),
    pickup: rbox(0.22, 0.26, 0.22, 0.05),
    regrec: rbox(0.9, 0.3, 0.7, 0.05),
    rrFin: box(0.9, 0.12, 0.04),
    battery: rbox(1.0, 0.85, 0.65, 0.08),
    terminal: cylY(0.07, 0.12, 10),
    ecu: rbox(0.9, 0.24, 0.7, 0.06),
    bar: cylX(0.08, 1.3, 12),
    grip: cylX(0.12, 0.5, 14),
    switchBox: rbox(0.3, 0.22, 0.26, 0.05),
    rocker: rbox(0.12, 0.08, 0.16, 0.03),
    lampShell: new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2),
    lens: cylY(0.4, 0.04, 24).rotateX(Math.PI / 2),
    lampStand: cylY(0.05, 1.6, 8),
    spark: new THREE.IcosahedronGeometry(0.16, 0),
  }
}

export default function IgnitionScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.ignition
  const c = useStore((st) => st.controls.ignition)
  const wires = useMemo(() => Object.fromEntries(Object.entries(W).map(([k, p]) => [k, tube(p, k === 'hv' ? 0.05 : 0.035, false, 24)])), [])

  const rotor = useRef()
  const spark = useRef()
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#E7D6FF' }), [])
  const coilGlow = useMemo(() => {
    const col = new THREE.Color()
    return () => col.setRGB(0.45, 0.2, 0.9).multiplyScalar(s.coil * 0.6 + s.spark * 0.5)
  }, [s])
  const lampGlow = useMemo(() => {
    const col = new THREE.Color()
    return () => (useStore.getState().controls.ignition.headlight ? col.setRGB(1, 0.9, 0.5).multiplyScalar(0.55 * Math.min(1, (s.batteryV - 10.5) / 2)) : col.setRGB(0, 0, 0))
  }, [s])
  const rrGlow = useMemo(() => {
    const col = new THREE.Color()
    return () => col.setRGB(1, 0.3, 0.05).multiplyScalar(Math.min(0.3, s.gen / 60))
  }, [s])

  useFrame(() => {
    rotor.current.rotation.x = s.angle
    spark.current.visible = s.spark > 0.2
    if (s.spark > 0.2) {
      spark.current.scale.setScalar(0.7 + Math.random() * 0.7)
      spark.current.rotation.set(Math.random() * 6, Math.random() * 6, 0)
    }
  })

  return (
    <Diorama
      props={[
        { type: 'bolts', position: [3.6, 0, 3.4] },
        { type: 'crate', position: [3.6, 0, -3.6], rotation: 0.3 },
        { type: 'grass', position: [-3.9, 0, -3.8] },
      ]}
    >
      {/* engine stub */}
      <Part geometry={G.crankcase} color={C.steel} position={[0, RY, 0]} />
      <Part geometry={G.cylinder} color={C.steel} position={[0, 2.6, 0]} />
      {[2.2, 2.45, 2.7, 2.95].map((y) => (
        <Part key={y} geometry={G.fin} color={C.steel} position={[0, y, 0]} ow={2} />
      ))}
      <Part geometry={G.head} color={C.steelDark} position={[0, 3.3, 0]} />

      {/* spark plug + coil */}
      <Part geometry={G.plugBody} color={C.steel} part="plug" position={[0, PLUG_Y + 0.0, 0]} />
      <Part geometry={G.plugHex} color={C.steel} part="plug" position={[0, PLUG_Y + 0.22, 0]} />
      <Part geometry={G.plugIns} color={C.white} part="plug" position={[0, PLUG_Y + 0.45, 0]} />
      <mesh ref={spark} geometry={G.spark} material={sparkMat} position={[0.22, PLUG_Y - 0.05, 0.22]} renderOrder={6} />
      <Label part="plug" text="SPARK PLUG" position={[0.15, PLUG_Y + 0.25, 0.1]} stem={28} />
      <group position={[-0.35, 4.6, 0.3]}>
        <Part geometry={G.coil} color={C.purple} part="coil" glow={coilGlow} />
        <Part geometry={G.coilBand} color={C.charcoal} part="coil" position={[0, 0.3, 0]} outline={false} />
        <Part geometry={G.coilBand} color={C.charcoal} part="coil" position={[0, -0.3, 0]} outline={false} />
        <Label part="coil" text="COIL" position={[0, 0.4, 0]} stem={16} />
      </group>
      <Part geometry={wires.hv} color={C.red} part="coil" ow={1.6} />

      {/* stator inside the spinning rotor (axis X) */}
      <group position={[RX, RY, 0]}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2
          return (
            <group key={i} rotation={[a, 0, 0]}>
              <Part geometry={G.pole} color={C.steelDark} part="stator" position={[0.1, 0.5, 0]} ow={1.6} />
              <Part geometry={G.winding} color={C.copper} part="stator" position={[0.1, 0.4, 0]} ow={1.6} />
            </group>
          )
        })}
        <Part geometry={G.statorCore} color={C.steelDark} part="stator" position={[0.1, 0, 0]} />
        <group ref={rotor}>
          <Part geometry={G.rotorBack} color={C.charcoal} part="stator" position={[-0.18, 0, 0]} />
          <Part geometry={G.rotor} color={C.charcoal} part="stator" position={[0.05, 0, 0]} ow={2} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2
            return (
              <Part key={i} geometry={G.magnet} color={i % 2 ? C.red : C.blue} part="stator" position={[0.05, 0.76 * Math.cos(a), 0.76 * Math.sin(a)]} rotation={[a, 0, 0]} outline={false} />
            )
          })}
          <Part geometry={G.reluctor} color={C.mustard} part="pickup" position={[0.05, 1.03, 0]} ow={1.6} />
        </group>
        <Part geometry={G.pickup} color={C.sky} part="pickup" position={[0.15, 1.22, 0.05]} />
        <Label part="stator" text="STATOR" position={[0.3, -0.5, 0.3]} stem={30} />
        <Label part="pickup" text="CRANK SENSOR" position={[0.2, 1.35, 0.05]} stem={12} />
      </group>

      {/* regulator/rectifier */}
      <group position={[2.2, 0.3, -1.65]}>
        <Part geometry={G.regrec} color={C.charcoal} part="regrec" glow={rrGlow} />
        {[-0.24, -0.08, 0.08, 0.24].map((z) => (
          <Part key={z} geometry={G.rrFin} color={C.charcoal} part="regrec" position={[0, 0.2, z]} ow={1.4} />
        ))}
        <Label part="regrec" text="REG/REC" position={[0, 0.3, 0]} stem={16} />
      </group>

      {/* battery */}
      <group position={[-0.9, 0.43, 2.45]}>
        <Part geometry={G.battery} color={C.charcoal} part="battery" />
        <Part geometry={G.terminal} color={C.red} part="battery" position={[0.32, 0.48, 0]} ow={1.6} />
        <Part geometry={G.terminal} color={C.steel} part="battery" position={[-0.32, 0.48, 0]} ow={1.6} />
        <Label part="battery" text="BATTERY" position={[0, 0.55, 0.15]} stem={14} />
      </group>

      {/* ECU */}
      <group position={[-2.3, 0.15, 1.35]}>
        <Part geometry={G.ecu} color={C.teal} part="ecu" />
        <Label part="ecu" text="ECU" position={[0, 0.14, 0]} stem={14} />
      </group>

      {/* handlebar kill switch */}
      <group position={[-2.6, 3.8, 2.3]}>
        <Part geometry={G.bar} color={C.steel} part="kill" position={[0.55, 0, 0]} />
        <Part geometry={G.grip} color={C.rubber} part="kill" position={[-0.35, 0, 0]} />
        <Part geometry={G.switchBox} color={C.charcoal} part="kill" position={[0.05, 0, 0]} />
        <Part geometry={G.rocker} color={C.red} part="kill" position={[0.05, 0.14, 0]} rotation={[c.kill ? 0.5 : -0.5, 0, 0]} ow={1.6} />
        <Label part="kill" text="KILL SWITCH" position={[0.05, 0.2, 0]} stem={16} />
      </group>

      {/* headlight */}
      <group position={[1.8, 0, 2.6]}>
        <Part geometry={G.lampStand} color={C.charcoal} part="headlight" position={[0, 0.8, 0]} />
        <group position={[0, 1.8, 0]}>
          <Part geometry={G.lampShell} color={C.mustard} part="headlight" />
          <Part geometry={G.lens} color={C.white} part="headlight" position={[0, 0, 0.02]} glow={lampGlow} ow={2} />
        </group>
        <Label part="headlight" text="HEADLIGHT" position={[0, 2.3, 0]} stem={12} />
      </group>

      {/* wiring */}
      {[
        ['charge1', C.mustard, 'regrec'],
        ['charge2', C.red, 'battery'],
        ['supply', C.red, 'battery'],
        ['coil', C.charcoal, 'coil'],
        ['trigger', C.sky, 'pickup'],
        ['kill', C.charcoal, 'kill'],
        ['lamp', C.mustard, 'headlight'],
      ].map(([k, col, part]) => (
        <Part key={k} geometry={wires[k]} color={col} part={part} ow={1.4} />
      ))}

      {/* flows */}
      <Flow points={W.charge1} color={C.green} speed={() => s.speeds.charge} active={() => s.gen > 0.5} arrows={2} width={3} />
      <Flow points={W.charge2} color={C.green} speed={() => (s.net > 0 ? s.speeds.charge : -s.speeds.load)} arrows={2} width={3} />
      <Flow points={W.supply} color={C.mustard} speed={() => s.speeds.load} arrows={2} width={3} />
      <Flow points={W.coil.slice()} color={C.mustard} speed={() => s.speeds.lowv} active={() => s.running} arrows={2} width={3} />
      <Flow points={W.lamp} color={C.mustard} speed={() => s.speeds.load} active={() => c.headlight} arrows={2} width={3} />
      <Flow points={W.trigger} color={C.sky} speed={() => s.speeds.trigger} arrows={2} width={2.5} dash={0.1} gap={0.12} />
      <Flow points={W.hv} color={C.purple} speed={() => s.speeds.hv} active={() => s.spark > 0.1} arrows={1} width={5} />

      <ValueChip
        position={[-1.55, 0.95, 2.95]}
        caption="BATTERY"
        get={() => `${s.batteryV.toFixed(1)} V · ${s.net >= 0 ? 'CHARGING' : 'DRAINING'}`}
        tone={() => (s.net >= 0 ? 'cool' : 'warn')}
        stem={10}
      />
      <ValueChip position={[1.4, 3.6, 0.6]} caption="SPARK TIMING" get={() => `${Math.round(s.advance)}° before TDC`} stem={10} />
      <ValueChip
        position={[RX + 0.3, RY - 1.2, 1.0]}
        caption="ENGINE"
        get={() => (s.rpm > 50 ? `${fmt(Math.round(s.rpm / 10) * 10)} rpm` : 'STOPPED')}
        tone={() => (s.rpm < 50 ? 'hot' : '')}
        stem={8}
      />
    </Diorama>
  )
}
