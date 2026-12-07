import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { cylX, cylY, cylZ, rbox, box } from '../three/geo'
import { C } from '../theme'
import { sims } from '../sim'
import { STEER } from '../sim/steering'
import { useStore } from '../store'

const speedNow = () => useStore.getState().controls.steering.speed

const RAKE = (25 * Math.PI) / 180
const HEAD = [0, 1.63, 1.0]
const GRID = 1.6
const N = 3 // tiles each side
const SPAN = GRID * (2 * N + 1)

export const turnText = (s) => {
  if (Math.abs(s.yawRate) < 0.03) return 'STRAIGHT'
  const dir = s.yawRate > 0 ? 'RIGHT' : 'LEFT'
  return dir
}

function makeGeo() {
  return {
    tyre: new THREE.TorusGeometry(0.52, 0.2, 14, 40).rotateY(Math.PI / 2),
    rim: new THREE.TorusGeometry(0.42, 0.05, 8, 32).rotateY(Math.PI / 2),
    hub: cylX(0.12, 0.36, 14),
    frame: rbox(0.24, 0.26, 2.1, 0.08),
    engine: rbox(0.7, 0.72, 0.9, 0.12),
    tank: rbox(0.78, 0.48, 0.95, 0.2),
    seat: rbox(0.55, 0.16, 0.95, 0.07),
    tail: rbox(0.42, 0.22, 0.6, 0.08),
    exhaust: cylZ(0.12, 1.2, 14),
    forkLeg: cylY(0.07, 1.05, 12),
    bar: cylX(0.06, 1.3, 10),
    grip: cylX(0.085, 0.3, 10),
    lamp: cylZ(0.2, 0.2, 16),
    torso: new THREE.CapsuleGeometry(0.28, 0.6, 6, 12),
    helmet: new THREE.SphereGeometry(0.3, 18, 14),
    visor: rbox(0.36, 0.14, 0.12, 0.05),
    arm: rbox(0.13, 0.13, 0.8, 0.06),
    thigh: rbox(0.18, 0.18, 0.75, 0.08),
    shin: rbox(0.16, 0.6, 0.16, 0.07),
    tile: box(0.5, 0.025, 0.14),
    dot: cylY(0.08, 0.025, 10),
  }
}

export default function SteeringScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.steering

  const yaw = useRef()
  const lean = useRef()
  const steer = useRef()
  const spinF = useRef()
  const spinR = useRef()
  const tiles = useRef([])
  const path = useRef()
  const trail = useRef()
  const spin = useRef(0)

  const tileHome = useMemo(() => {
    const t = []
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) t.push([i * GRID + (j % 2) * 0.8, j * GRID])
    return t
  }, [])
  const pathBuf = useMemo(() => new Float32Array(40 * 3), [])
  const trailBuf = useMemo(() => new Float32Array(60 * 3), [])
  const init40 = useMemo(() => Array.from({ length: 40 }, () => [0, 0.08, 0]), [])
  const init60 = useMemo(() => Array.from({ length: 60 }, () => [0, 0.06, 0]), [])

  useFrame((_, dt) => {
    const v = speedNow() / 3.6
    yaw.current.rotation.y = s.yaw
    lean.current.rotation.z = s.lean
    steer.current.rotation.y = -s.steer * 2.2 // exaggerated so it can be seen
    spin.current += ((v * STEER.VIS) / 0.72) * dt
    spinF.current.rotation.x = spin.current
    spinR.current.rotation.x = spin.current

    tiles.current.forEach((t, i) => {
      if (!t) return
      const [hx, hz] = tileHome[i]
      let x = (hx - s.x) % SPAN
      let z = (hz - s.z) % SPAN
      if (x < -SPAN / 2) x += SPAN
      if (x > SPAN / 2) x -= SPAN
      if (z < -SPAN / 2) z += SPAN
      if (z > SPAN / 2) z -= SPAN
      t.position.set(x, 0.015, z)
      t.visible = Math.abs(x) < 4.5 && Math.abs(z) < 4.5
    })

    // predicted path (next ~2.5 s at the current turn rate)
    let h = s.yaw
    let px = 0
    let pz = 0
    for (let i = 0; i < 40; i++) {
      pathBuf[i * 3] = px
      pathBuf[i * 3 + 1] = 0.08
      pathBuf[i * 3 + 2] = pz
      h -= s.yawRate * 0.065
      px += Math.sin(h) * v * STEER.VIS * 0.065
      pz += Math.cos(h) * v * STEER.VIS * 0.065
      if (Math.abs(px) > 4.4 || Math.abs(pz) > 4.4) {
        px = Math.max(-4.4, Math.min(4.4, px))
        pz = Math.max(-4.4, Math.min(4.4, pz))
      }
    }
    path.current?.geometry.setPositions(pathBuf)

    // tyre track behind
    const tr = s.trail
    for (let i = 0; i < 60; i++) {
      const p = tr[Math.max(0, tr.length - 60 + i)] || [s.x, s.z]
      trailBuf[i * 3] = Math.max(-4.6, Math.min(4.6, p[0] - s.x))
      trailBuf[i * 3 + 1] = 0.05
      trailBuf[i * 3 + 2] = Math.max(-4.6, Math.min(4.6, p[1] - s.z))
    }
    trail.current?.geometry.setPositions(trailBuf)
  })

  return (
    <Diorama props={[]}>
      {/* moving ground markers give a sense of travel */}
      {tileHome.map((_, i) => (
        <Part key={i} ref={(el) => (tiles.current[i] = el)} geometry={i % 3 ? G.dot : G.tile} color={C.sandDark} outline={false} />
      ))}
      <Line ref={trail} points={init60} color={C.ink} lineWidth={3} transparent opacity={0.35} dashed dashSize={0.12} gapSize={0.1} />
      <Line ref={path} points={init40} color={C.orange} lineWidth={5} />

      <group ref={yaw}>
        <group ref={lean}>
          {/* rear wheel */}
          <group position={[0, 0.72, -1.15]}>
            <group ref={spinR}>
              <Part geometry={G.tyre} color={C.rubber} part="tyre" />
              <Part geometry={G.rim} color={C.charcoal} part="tyre" outline={false} />
              <Part geometry={G.hub} color={C.steel} part="tyre" />
            </group>
            <Label part="tyre" text="TYRE PROFILE" position={[0, -0.55, -0.2]} stem={12} />
          </group>

          {/* frame, engine, bodywork */}
          <Part geometry={G.frame} color={C.red} part="frame" position={[0, 1.25, 0.05]} rotation={[-0.1, 0, 0]} />
          <Part geometry={G.engine} color={C.steel} part="frame" position={[0, 0.82, 0.15]} />
          <Part geometry={G.tank} color={C.red} part="frame" position={[0, 1.5, 0.45]} />
          <Part geometry={G.seat} color={C.charcoal} part="frame" position={[0, 1.35, -0.45]} />
          <Part geometry={G.tail} color={C.red} part="frame" position={[0, 1.42, -1.05]} />
          <Part geometry={G.exhaust} color={C.steelDark} part="frame" position={[0.38, 0.62, -0.75]} />
          <Label part="frame" text="FRAME" position={[0.4, 1.6, 0.5]} stem={18} />

          {/* rider */}
          <group position={[0, 0, -0.1]}>
            <Part geometry={G.torso} color={C.blue} part="rider" position={[0, 2.05, -0.15]} rotation={[0.55, 0, 0]} />
            <Part geometry={G.helmet} color={C.white} part="rider" position={[0, 2.62, 0.25]} />
            <Part geometry={G.visor} color={C.charcoal} part="rider" position={[0, 2.6, 0.52]} outline={false} />
            {[-1, 1].map((k) => (
              <group key={k}>
                <Part geometry={G.arm} color={C.blue} part="rider" position={[k * 0.38, 2.05, 0.45]} rotation={[0.55, 0, 0]} />
                <Part geometry={G.thigh} color={C.charcoal} part="rider" position={[k * 0.35, 1.45, -0.05]} rotation={[-0.2, 0, 0]} />
                <Part geometry={G.shin} color={C.charcoal} part="rider" position={[k * 0.4, 1.05, 0.25]} rotation={[0.35, 0, 0]} />
              </group>
            ))}
            <Label part="rider" text="RIDER" position={[0, 2.95, 0.2]} stem={14} />
          </group>

          {/* steering head: raked fork, bars, front wheel */}
          <group position={HEAD} rotation={[-RAKE, 0, 0]}>
            <group ref={steer}>
              {[-1, 1].map((k) => (
                <Part key={k} geometry={G.forkLeg} color={C.mustard} part="fork" position={[k * 0.24, -0.5, 0]} />
              ))}
              <Part geometry={G.bar} color={C.steel} part="bars" position={[0, 0.22, -0.1]} />
              <Part geometry={G.grip} color={C.rubber} part="bars" position={[0.6, 0.22, -0.1]} />
              <Part geometry={G.grip} color={C.rubber} part="bars" position={[-0.6, 0.22, -0.1]} />
              <Part geometry={G.lamp} color={C.mustard} part="fork" position={[0, -0.05, 0.25]} />
              <group position={[0, -1.05, 0.1]}>
                <group ref={spinF}>
                  <Part geometry={G.tyre} color={C.rubber} part="front" />
                  <Part geometry={G.rim} color={C.charcoal} part="front" outline={false} />
                  <Part geometry={G.hub} color={C.steel} part="front" />
                </group>
                <Label part="front" text="FRONT WHEEL" position={[0.15, -0.35, 0.45]} stem={12} />
              </group>
              <Label part="bars" text="HANDLEBAR" position={[0.65, 0.3, -0.1]} stem={20} />
              <Label part="fork" text="RAKE & TRAIL" position={[0.25, -0.45, 0.05]} stem={10} />
            </group>
          </group>
        </group>

        <ValueChip
          position={[0, 3.4, -0.3]}
          caption="LEAN"
          get={() => {
            const d = Math.round((Math.abs(s.lean) * 180) / Math.PI)
            return d < 1 ? 'UPRIGHT' : `${d}° ${s.lean > 0 ? 'RIGHT' : 'LEFT'}`
          }}
          stem={10}
        />
      </group>

      <ValueChip
        position={[-2.6, 0.2, 2.6]}
        caption="TURNING"
        get={() => turnText(s)}
        tone={() => (Math.abs(s.yawRate) < 0.03 ? '' : 'warn')}
        stem={8}
      />
      <ValueChip
        position={[2.6, 0.2, -2.6]}
        caption="MODE"
        get={() => (s.blend > 0.5 ? 'COUNTERSTEERING' : 'DIRECT STEERING')}
        tone={() => (s.blend > 0.5 ? 'cool' : '')}
        stem={8}
      />
    </Diorama>
  )
}
