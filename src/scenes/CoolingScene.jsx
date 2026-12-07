import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { annulusSectorY, cylY, cylZ, rbox, box, tube } from '../three/geo'
import { makeToonMaterial } from '../three/toon'
import { C } from '../theme'
import { sims } from '../sim'
import { COOL, tempLabel } from '../sim/cooling'

const D = Math.PI / 180
const CUT0 = 45 * D
const CUT1 = 225 * D
const RAD = { x: -2.25, y: 1.75, z: 0.7 } // radiator centre (faces −X, the front of the bike)
const TSTAT = [0.15, 3.55, 0.75]
const PUMP = [0.35, 0.75, 1.05]

const TOP_HOSE = [
  [TSTAT[0], TSTAT[1], TSTAT[2] + 0.25],
  [-0.6, 3.75, 1.2],
  [-1.6, 3.35, 0.9],
  [RAD.x, 3.0, RAD.z + 0.2],
]
const BOTTOM_HOSE = [
  [RAD.x, 0.5, RAD.z + 0.3],
  [-1.4, 0.35, 1.5],
  [-0.4, 0.45, 1.6],
  [PUMP[0], PUMP[1], PUMP[2] + 0.25],
]
const BYPASS = [
  [TSTAT[0] + 0.25, TSTAT[1] - 0.1, TSTAT[2] + 0.15],
  [0.9, 2.5, 1.25],
  [0.8, 1.2, 1.3],
  [PUMP[0] + 0.25, PUMP[1] + 0.2, PUMP[2] + 0.1],
]
const JACKET = [
  [PUMP[0], PUMP[1] + 0.2, PUMP[2] - 0.2],
  [0.3, 1.3, 0.55],
  [-0.35, 2.2, -0.55],
  [0.3, 3.1, 0.5],
  [TSTAT[0], TSTAT[1] - 0.25, TSTAT[2]],
]

function makeGeo() {
  return {
    liner: annulusSectorY(0.48, 0.56, CUT0, CUT1, 2.6),
    jacket: annulusSectorY(0.56, 0.82, CUT0, CUT1, 2.5),
    wall: annulusSectorY(0.82, 0.96, CUT0, CUT1, 2.6),
    crankcase: rbox(2.2, 0.75, 1.9, 0.16),
    head: rbox(2.0, 0.55, 2.0, 0.14),
    piston: cylY(0.46, 0.4, 24),
    tstatHousing: rbox(0.55, 0.45, 0.6, 0.08),
    tstatValve: cylZ(0.17, 0.05, 18),
    wax: cylZ(0.08, 0.22, 10),
    pumpHousing: cylZ(0.38, 0.22, 24),
    impeller: box(0.62, 0.07, 0.08),
    radCore: rbox(0.16, 2.3, 2.1, 0.03),
    radTank: rbox(0.3, 0.32, 2.3, 0.08),
    radFin: box(0.18, 0.03, 2.04),
    radCap: cylY(0.14, 0.12, 16),
    fanShroud: cylY(0.85, 0.12, 32, 0.85).rotateZ(Math.PI / 2),
    fanHub: cylY(0.16, 0.18, 14).rotateZ(Math.PI / 2),
    blade: rbox(0.05, 0.62, 0.22, 0.03),
    bottle: rbox(0.5, 0.8, 0.4, 0.12),
    bottleFill: box(0.44, 1, 0.34),
    overflow: tube([[RAD.x, 3.2, RAD.z - 0.6], [-1.9, 3.8, -0.4], [-1.3, 3.75, -1.6]], 0.03),
    topHose: tube(TOP_HOSE, 0.13),
    bottomHose: tube(BOTTOM_HOSE, 0.13),
    bypass: tube(BYPASS, 0.07),
    sensor: cylY(0.06, 0.3, 10),
    steam: new THREE.IcosahedronGeometry(0.25, 1),
  }
}

const cold = new THREE.Color('#3D6FD1')
const warm = new THREE.Color('#F2B632')
const hot = new THREE.Color('#E5533D')
function tempColor(t, out) {
  const k = (t - 25) / 85
  return k < 0.6 ? out.copy(cold).lerp(warm, k / 0.6) : out.copy(warm).lerp(hot, Math.min(1, (k - 0.6) / 0.4))
}

export default function CoolingScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.cooling

  const valve = useRef()
  const impeller = useRef()
  const fan = useRef()
  const fill = useRef()
  const steam = useRef([])
  const jacketMat = useMemo(() => makeToonMaterial(C.blue), [])
  const steamMat = useMemo(() => {
    const m = makeToonMaterial(C.white, { opacity: 0.7 })
    m.depthWrite = false
    return m
  }, [])
  const tmp = useMemo(() => new THREE.Color(), [])
  const radGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => c.setRGB(1, 0.3, 0.05).multiplyScalar(Math.max(0, (s.temp - 60) / 60) * 0.25 * s.thermo)
  }, [s])
  const engineGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => c.setRGB(1, 0.25, 0.05).multiplyScalar(Math.max(0, (s.temp - 105) / 20) * 0.5)
  }, [s])

  useFrame(({ clock }) => {
    tempColor(s.temp, tmp)
    jacketMat.color.copy(tmp)
    valve.current.position.z = 0.08 + s.thermo * 0.22
    impeller.current.rotation.z = s.pumpAngle
    fan.current.rotation.x = s.fanAngle
    fill.current.scale.y = 0.3 + Math.min(1, (s.temp - 25) / 95) * 0.4
    fill.current.position.y = -0.38 + fill.current.scale.y / 2
    const boiling = s.temp > COOL.BOIL - 3
    const t = clock.elapsedTime
    steam.current.forEach((p, i) => {
      if (!p) return
      const life = (t * 0.9 + i / steam.current.length) % 1
      p.visible = boiling
      p.position.set(RAD.x + Math.sin(i * 3) * 0.2, 3.35 + life * 1.4, RAD.z - 0.6 + Math.cos(i * 5) * 0.2)
      p.scale.setScalar(0.4 + life)
    })
    steamMat.opacity = boiling ? 0.6 : 0
  })

  return (
    <Diorama
      props={[
        { type: 'cone', position: [3.7, 0, 3.6] },
        { type: 'can', position: [3.6, 0, -3.6], rotation: 2.4 },
        { type: 'grass', position: [-3.9, 0, 3.8] },
      ]}
    >
      {/* engine with a cut-open water jacket */}
      <Part geometry={G.crankcase} color={C.steel} position={[0, 0.38, -0.1]} glow={engineGlow} />
      <Part geometry={G.liner} color={C.steel} part="jacket" position={[0, 0.75, 0]} />
      <mesh geometry={G.jacket} material={jacketMat} position={[0, 0.8, 0]} />
      <Part geometry={G.wall} color={C.steel} part="jacket" position={[0, 0.75, 0]} glow={engineGlow} />
      <Part geometry={G.piston} color={C.red} position={[0, 2.1, 0]} />
      <Part geometry={G.head} color={C.steelDark} part="jacket" position={[0, 3.62, -0.15]} glow={engineGlow} />
      <Label part="jacket" text="WATER JACKET" position={[-0.55, 2.2, -0.55]} stem={22} />

      {/* thermostat housing (valve slides open along Z) */}
      <group position={TSTAT}>
        <Part geometry={G.tstatHousing} color={C.steel} part="thermostat" position={[0, 0, 0.05]} />
        <group ref={valve} position={[0, 0, 0.08]}>
          <Part geometry={G.tstatValve} color={C.mustard} part="thermostat" position={[0, 0, 0.3]} ow={2} />
          <Part geometry={G.wax} color={C.copper} part="thermostat" position={[0, 0, 0.15]} ow={1.6} />
        </group>
        <Part geometry={G.sensor} color={C.purple} part="sensor" position={[0.3, 0.3, 0]} rotation={[0, 0, -0.6]} ow={1.6} />
        <Label part="thermostat" text="THERMOSTAT" position={[0, 0.25, 0.45]} stem={20} />
        <Label part="sensor" text="TEMP SENSOR" position={[0.4, 0.42, 0]} stem={46} />
      </group>

      {/* water pump with visible impeller */}
      <group position={PUMP}>
        <Part geometry={G.pumpHousing} color={C.teal} part="pump" />
        <group ref={impeller} position={[0, 0, 0.13]}>
          <Part geometry={G.impeller} color={C.white} part="pump" ow={1.6} />
          <Part geometry={G.impeller} color={C.white} part="pump" rotation={[0, 0, Math.PI / 2]} ow={1.6} />
        </group>
        <Label part="pump" text="WATER PUMP" position={[0.2, -0.25, 0.2]} stem={12} />
      </group>

      {/* hoses */}
      <Part geometry={G.topHose} color={C.charcoal} part="radiator" ow={2} />
      <Part geometry={G.bottomHose} color={C.charcoal} part="radiator" ow={2} />
      <Part geometry={G.bypass} color={C.charcoal} part="thermostat" ow={1.6} />

      {/* radiator, cap, fan */}
      <group position={[RAD.x, RAD.y, RAD.z]}>
        <Part geometry={G.radCore} color={C.steelDark} part="radiator" glow={radGlow} />
        {Array.from({ length: 14 }, (_, i) => (
          <Part key={i} geometry={G.radFin} color={C.steel} part="radiator" position={[0, -1.05 + i * 0.16, 0]} outline={false} />
        ))}
        <Part geometry={G.radTank} color={C.charcoal} part="radiator" position={[0, 1.25, 0]} />
        <Part geometry={G.radTank} color={C.charcoal} part="radiator" position={[0, -1.25, 0]} />
        <Part geometry={G.radCap} color={C.red} part="cap" position={[0, 1.47, -0.6]} />
        <Label part="radiator" text="RADIATOR" position={[-0.1, -0.4, 1.05]} stem={14} />
        <Label part="cap" text="RAD CAP" position={[0, 1.55, -0.6]} stem={16} />
        <group position={[0.5, 0, 0]}>
          <Part geometry={G.fanShroud} color={C.charcoal} part="fan" />
          <group ref={fan}>
            <Part geometry={G.fanHub} color={C.steelDark} part="fan" position={[0.05, 0, 0]} />
            {Array.from({ length: 5 }, (_, i) => {
              const a = (i / 5) * Math.PI * 2
              return (
                <group key={i} rotation={[a, 0, 0]}>
                  <Part geometry={G.blade} color={C.charcoal} part="fan" position={[0.06, 0.42, 0]} rotation={[0, 0.5, 0]} ow={1.6} />
                </group>
              )
            })}
          </group>
          <Label part="fan" text="FAN" position={[0.1, 0.85, 0.3]} stem={12} />
        </group>
      </group>

      {/* expansion tank */}
      <group position={[-1.3, 3.25, -1.75]}>
        <Part geometry={G.bottle} color={C.white} part="expansion" opacity={0.85} />
        <group ref={fill}>
          <mesh geometry={G.bottleFill} material={jacketMat} />
        </group>
        <Label part="expansion" text="EXPANSION TANK" position={[0, 0.45, 0]} stem={14} />
      </group>
      <Part geometry={G.overflow} color={C.charcoal} part="expansion" ow={1.2} />

      {/* steam when boiling */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(el) => (steam.current[i] = el)} geometry={G.steam} material={steamMat} renderOrder={8} />
      ))}

      {/* flows */}
      <Flow points={JACKET} color={C.mustard} speed={() => s.speeds.engine} arrows={3} width={3} />
      <Flow points={TOP_HOSE} color={C.red} speed={() => s.speeds.radiator} active={() => s.thermo > 0.03} arrows={3} />
      <Flow
        points={[[RAD.x, 2.85, RAD.z + 0.25], [RAD.x, 1.7, RAD.z + 0.3], [RAD.x, 0.6, RAD.z + 0.3]]}
        color={C.sky}
        speed={() => s.speeds.radiator}
        active={() => s.thermo > 0.03}
        arrows={2}
        width={3}
      />
      <Flow points={BOTTOM_HOSE} color={C.blue} speed={() => s.speeds.radiator} active={() => s.thermo > 0.03} arrows={3} />
      <Flow points={BYPASS} color={C.mustard} speed={() => s.speeds.bypass} active={() => s.thermo < 0.97} arrows={2} width={3} />
      {[1.0, 1.8, 2.6].map((y) => (
        <Flow key={y} points={[[-4.4, y, RAD.z], [-3.2, y, RAD.z], [-1.2, y, RAD.z]]} color="#7CC4E8" speed={() => s.speeds.air} arrows={2} width={3} dash={0.4} gap={0.3} />
      ))}

      <ValueChip
        position={[0.2, 4.4, -0.2]}
        caption="COOLANT"
        get={() => `${Math.round(s.temp)} °C · ${tempLabel(s.temp)}`}
        tone={() => (s.temp >= COOL.BOIL ? 'hot' : s.temp >= COOL.FAN_ON - 2 ? 'warn' : s.temp < 60 ? 'cool' : '')}
        stem={10}
      />
      <ValueChip position={[TSTAT[0] + 0.9, TSTAT[1] - 0.6, TSTAT[2] + 0.4]} caption="THERMOSTAT" get={() => `${Math.round(s.thermo * 100)}% open`} stem={8} />
      <ValueChip position={[RAD.x + 0.6, 0.2, RAD.z + 1.1]} caption="FAN" get={() => (s.fan ? 'ON' : 'OFF')} tone={() => (s.fan ? 'warn' : '')} stem={8} />
    </Diorama>
  )
}
