import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { annulusSectorY, cylX, cylY, box, rbox, springY } from '../three/geo'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { SUSP, comfortLabel } from '../sim/suspension'
import { useStore } from '../store'

const WR = 1.02 // wheel radius incl. tyre
const BODY_Y = 3.55 // body (lower triple clamp) height at rest
const LEG_X = 0.55
const D = Math.PI / 180
const SPAN = 9.2

function makeGeo() {
  return {
    tyre: new THREE.TorusGeometry(0.78, 0.24, 14, 56).rotateY(Math.PI / 2),
    rim: new THREE.TorusGeometry(0.62, 0.06, 8, 48).rotateY(Math.PI / 2),
    spoke: rbox(0.08, 0.6, 0.1, 0.03),
    hub: cylX(0.2, 0.9, 18),
    axle: cylX(0.07, 1.4, 10),
    // right leg is a cutaway so the internals show
    sliderCut: annulusSectorY(0.17, 0.23, 45 * D, 225 * D, 1.55),
    sliderSolid: cylY(0.23, 1.55, 20),
    stanchion: cylY(0.14, 1.9, 20),
    stanchionCut: annulusSectorY(0.11, 0.14, 45 * D, 225 * D, 1.9),
    spring: springY(0.1, 9, 1, 0.022),
    damperTube: cylY(0.075, 1.0, 14),
    rod: cylY(0.03, 1.6, 8),
    piston: cylY(0.075, 0.07, 14),
    cap: cylY(0.13, 0.14, 6),
    clamp: rbox(1.5, 0.22, 0.5, 0.06),
    bar: cylX(0.07, 1.9, 12),
    grip: cylX(0.1, 0.4, 12),
    frame: rbox(0.5, 0.42, 2.6, 0.12),
    tank: rbox(0.95, 0.65, 1.2, 0.25),
    seat: rbox(0.7, 0.2, 1.0, 0.09),
    lamp: cylY(0.3, 0.2, 20),
    lens: cylY(0.24, 0.04, 20),
    road: rbox(3.4, 0.05, SPAN + 0.2, 0.02),
    dash: box(0.14, 0.03, 0.7),
    bump: cylX(0.35, 3.3, 20, 0.35),
    hole: new THREE.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2),
  }
}

export default function SuspensionScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.suspension
  const road = useStore((st) => st.controls.suspension.road)

  const wheelG = useRef()
  const wheelSpin = useRef()
  const body = useRef()
  const springs = useRef([])
  const dashes = useRef([])
  const features = useRef([])
  const holeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2F3138' }), [])
  const holeRim = useMemo(() => new THREE.MeshBasicMaterial({ color: '#43464F' }), [])

  useFrame(() => {
    const zu = s.zu
    const zs = s.zs
    wheelG.current.position.y = WR + zu
    wheelSpin.current.rotation.x = -s.dist / WR
    body.current.position.y = BODY_Y + zs

    // spring runs from the slider floor up to the stanchion cap
    const bottom = WR + zu + 0.25
    const top = BODY_Y + zs - 0.05
    springs.current.forEach((sp) => {
      if (!sp) return
      sp.position.y = bottom
      sp.scale.y = Math.max(0.2, top - bottom)
    })

    // road furniture scrolls under the wheel
    for (let i = 0; i < dashes.current.length; i++) {
      const d = dashes.current[i]
      let z = ((i * SPAN) / dashes.current.length + s.dist) % SPAN
      if (z < 0) z += SPAN
      d.position.z = z - SPAN / 2
    }
    const period = road === 'bumps' ? 4 : 6
    const n0 = Math.floor((s.dist - SPAN / 2) / period) - 1
    features.current.forEach((f, i) => {
      if (!f) return
      const d = (n0 + i) * period + period / 2 // feature centre in road distance
      const z = -(d - s.dist)
      f.position.z = z
      f.visible = road !== 'smooth' && Math.abs(z) < SPAN / 2 - 0.3
    })
  })

  const leg = (side) => {
    const cut = side > 0
    return (
      <group position={[side * LEG_X, 0, 0]}>
        {/* slider (moves with the wheel) */}
        <SliderFollow get={() => WR + s.zu}>
          <Part geometry={cut ? G.sliderCut : G.sliderSolid} color={C.charcoal} part="fork" position={[0, cut ? -0.05 : 0.72, 0]} />
          {cut && <Part geometry={G.damperTube} color={C.mustard} part="damper" position={[0, 0.6, 0]} ow={2} />}
        </SliderFollow>
        {/* stanchion (moves with the body) */}
        <SliderFollow get={() => BODY_Y + s.zs}>
          <Part geometry={cut ? G.stanchionCut : G.stanchion} color={C.steel} part="fork" position={[0, cut ? -1.9 : -0.95, 0]} />
          <Part geometry={G.cap} color={C.purple} part="preload" position={[0, 0.2, 0]} ow={2} />
          {cut && (
            <group>
              <Part geometry={G.rod} color={C.steelDark} part="damper" position={[0, -0.95, 0]} ow={1.6} />
              <Part geometry={G.piston} color={C.copper} part="valve" position={[0, -1.75, 0]} ow={1.6} />
            </group>
          )}
        </SliderFollow>
        <Part ref={(el) => (springs.current[cut ? 0 : 1] = el)} geometry={G.spring} color={C.red} part="spring" visible={cut} ow={1.6} />
      </group>
    )
  }

  return (
    <Diorama
      props={[
        { type: 'grass', position: [-3.9, 0, 3.5] },
        { type: 'grass', position: [3.8, 0, -3.2] },
        { type: 'cone', position: [-3.6, 0, -3.6] },
        { type: 'tyres', position: [3.6, 0, 3.4] },
      ]}
    >
      {/* road */}
      <Part geometry={G.road} color={C.asphalt} position={[0, 0.03, 0]} outline={false} />
      {Array.from({ length: 6 }, (_, i) => (
        <Part key={i} ref={(el) => (dashes.current[i] = el)} geometry={G.dash} color={C.white} position={[-1.3, 0.07, 0]} outline={false} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <group key={`${road}${i}`} ref={(el) => (features.current[i] = el)}>
          {road === 'bumps' ? (
            <Part geometry={G.bump} color={C.mustard} position={[0, 0.03, 0]} scale={[1, 0.4, 1]} ow={2} />
          ) : (
            <>
              <mesh geometry={G.hole} material={holeRim} position={[0, 0.062, 0]} scale={[3.4, 1, 1.15]} />
              <mesh geometry={G.hole} material={holeMat} position={[0, 0.065, 0]} scale={[3.0, 1, 0.9]} />
            </>
          )}
        </group>
      ))}

      {/* wheel (unsprung) */}
      <group ref={wheelG} position={[0, WR, 0]}>
        <group ref={wheelSpin}>
          <Part geometry={G.tyre} color={C.rubber} part="tyre" />
          <Part geometry={G.rim} color={C.green} part="tyre" outline={false} />
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2
            return <Part key={i} geometry={G.spoke} color={C.green} part="tyre" position={[0, 0.36 * Math.cos(a), 0.36 * Math.sin(a)]} rotation={[a, 0, 0]} ow={2} />
          })}
          <Part geometry={G.hub} color={C.steel} part="tyre" />
        </group>
        <Part geometry={G.axle} color={C.steelDark} part="tyre" />
        <Label part="tyre" text="TYRE" position={[0, -0.55, 0.85]} stem={12} />
      </group>

      {leg(1)}
      {leg(-1)}

      {/* sprung mass: clamps, bars, lamp, frame, tank, seat */}
      <group ref={body} position={[0, BODY_Y, 0]}>
        <Part geometry={G.clamp} color={C.charcoal} part="frame" position={[0, 0.0, 0]} />
        <Part geometry={G.clamp} color={C.charcoal} part="frame" position={[0, 0.55, 0]} />
        <Part geometry={G.bar} color={C.steel} part="frame" position={[0, 0.85, 0.15]} />
        <Part geometry={G.grip} color={C.rubber} part="frame" position={[0.9, 0.85, 0.15]} />
        <Part geometry={G.grip} color={C.rubber} part="frame" position={[-0.9, 0.85, 0.15]} />
        <Part geometry={G.lamp} color={C.mustard} part="frame" position={[0, 0.3, -0.45]} rotation={[Math.PI / 2, 0, 0]} />
        <Part geometry={G.lens} color={C.white} part="frame" position={[0, 0.3, -0.56]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
        <Part geometry={G.frame} color={C.blue} part="frame" position={[0, 0.25, 1.4]} rotation={[0.18, 0, 0]} />
        <Part geometry={G.tank} color={C.blue} part="frame" position={[0, 0.75, 1.2]} />
        <Part geometry={G.seat} color={C.charcoal} part="frame" position={[0, 0.62, 2.2]} />
        <Label part="frame" text="SPRUNG MASS" position={[0.4, 1.05, 1.3]} stem={16} />
        <Label part="preload" text="PRELOAD" position={[LEG_X, 0.3, 0]} stem={46} />
      </group>

      <Flow
        points={[
          [LEG_X + 0.03, 1.5, 0.08],
          [LEG_X + 0.03, 1.8, 0.08],
          [LEG_X + 0.03, 2.1, 0.08],
        ]}
        color={FLOW.oil}
        speed={() => s.speeds.oil}
        arrows={2}
        width={3}
        dash={0.12}
        gap={0.08}
      />

      <Label part="spring" text="SPRING" position={[LEG_X + 0.1, 2.75, 0.1]} stem={22} />
      <Label part="damper" text="DAMPER" position={[LEG_X, 1.35, 0.1]} stem={40} />
      <Label part="valve" text="VALVE STACK" position={[LEG_X, 1.8, 0.1]} stem={96} />
      <Label part="fork" text="FORK LEG" position={[-LEG_X, 2.9, 0.1]} stem={14} />

      <ValueChip
        position={[-1.2, 2.3, 0.6]}
        caption="TRAVEL"
        get={() => `${Math.round((s.zu - s.zs) * SUSP.UNIT_MM)} mm`}
        tone={() => (s.peakTravel > 90 ? 'hot' : s.peakTravel > 45 ? 'warn' : '')}
        stem={10}
      />
      <ValueChip
        position={[0, 5.2, 1.5]}
        caption="RIDE"
        get={() => comfortLabel(s, useStore.getState().controls.suspension)}
        tone={() => {
          const l = comfortLabel(s, useStore.getState().controls.suspension)
          return l === 'PLUSH' ? 'cool' : l === 'FIRM' ? 'warn' : 'hot'
        }}
        stem={10}
      />
    </Diorama>
  )
}

/** Group whose Y position follows a value each frame. */
function SliderFollow({ get, children }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.position.y = get()
  })
  return <group ref={ref}>{children}</group>
}
