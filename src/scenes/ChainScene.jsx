import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import { cylX, gearX, box, rbox, ringX } from '../three/geo'
import { makeToonMaterial, makeOutlineMaterial, ACCENT_COLOR } from '../three/toon'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { CHAIN, slackStatus } from '../sim/chain'
import { useStore } from '../store'

const CX = 0.55 // chain line
const F = { y: 2.35, z: -2.4 } // front sprocket centre
const R = { y: 2.12, z: 1.55 } // rear axle
const LINK = 0.15

/** Closed chain loop in the YZ plane: top run → front sprocket → sagging lower run → rear sprocket. */
function chainLoop(rf, rr, sag) {
  const pts = []
  const arc = (cy, cz, r, a0, a1, n) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      pts.push(new THREE.Vector3(CX, cy + r * Math.sin(a), cz + r * Math.cos(a)))
    }
  }
  // top run, rear → front
  for (let i = 1; i < 10; i++) {
    const t = i / 10
    pts.push(new THREE.Vector3(CX, R.y + rr + (F.y + rf - (R.y + rr)) * t, R.z + (F.z - R.z) * t))
  }
  arc(F.y, F.z, rf, Math.PI / 2, (3 * Math.PI) / 2, 14) // around the front
  for (let i = 1; i < 14; i++) {
    const t = i / 14
    const y = F.y - rf + (R.y - rr - (F.y - rf)) * t - sag * 4 * t * (1 - t)
    pts.push(new THREE.Vector3(CX, y, F.z + (R.z - F.z) * t))
  }
  arc(R.y, R.z, rr, -Math.PI / 2, Math.PI / 2, 22) // around the rear
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2)
}

function makeGeo() {
  const spokes = []
  return {
    tyre: new THREE.TorusGeometry(1.75, 0.36, 16, 64).rotateY(Math.PI / 2),
    rim: ringX(1.3, 1.45, 0.4),
    spoke: rbox(0.1, 1.2, 0.14, 0.03),
    hub: cylX(0.28, 0.6, 20),
    axle: cylX(0.08, 1.4, 10),
    swingarm: rbox(0.22, 0.3, 4.0, 0.08),
    pivot: cylX(0.2, 1.0, 16),
    adjuster: rbox(0.26, 0.34, 0.5, 0.05),
    adjBolt: cylX(0.05, 0.5, 8).rotateY(Math.PI / 2),
    slider: rbox(0.1, 0.08, 1.4, 0.03),
    caseStub: rbox(1.2, 1.5, 1.5, 0.14),
    shaftStub: cylX(0.14, 0.5, 12),
    link: box(0.08, 0.08, LINK * 0.78),
    spokes,
  }
}

/** ~80 instanced links running round the loop. */
function ChainLinks({ curve, color, strain }) {
  const ref = useRef()
  const oref = useRef()
  const count = Math.max(10, Math.round(curve.getLength() / LINK))
  const geo = useMemo(() => box(0.1, 0.1, LINK * 0.78), [])
  const mat = useMemo(() => makeToonMaterial(color), [color])
  const omat = useMemo(() => makeOutlineMaterial(1.8), [])
  const selected = useStore((s) => s.selectedPart === 'chain')
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const t = useMemo(() => new THREE.Vector3(), [])
  const Z = useMemo(() => new THREE.Vector3(0, 0, 1), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const s = sims.chain
  useEffect(() => () => mat.dispose(), [mat])

  useFrame(({ clock }) => {
    const len = curve.getLength()
    for (let i = 0; i < count; i++) {
      let u = (i / count + s.chainOff / len) % 1
      if (u < 0) u += 1
      curve.getPointAt(u, p)
      curve.getTangentAt(u, t)
      q.setFromUnitVectors(Z, t)
      m.compose(p, q, one)
      ref.current.setMatrixAt(i, m)
      oref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
    oref.current.instanceMatrix.needsUpdate = true
    const e = selected ? 0.2 + 0.1 * Math.sin(clock.elapsedTime * 5) : 0
    mat.emissive.copy(ACCENT_COLOR).multiplyScalar(e)
    if (strain()) mat.emissive.setRGB(0.5 + 0.2 * Math.sin(clock.elapsedTime * 10), 0.05, 0)
  })

  const pick = {
    onClick: (e) => {
      if (e.delta > 6) return
      e.stopPropagation()
      useStore.getState().selectPart('chain')
    },
    onPointerOver: (e) => {
      e.stopPropagation()
      useStore.getState().setHovered('chain')
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      useStore.getState().setHovered(null)
      document.body.style.cursor = ''
    },
  }
  return (
    <group>
      <instancedMesh key={`o${count}`} ref={oref} args={[geo, omat, count]} frustumCulled={false} />
      <instancedMesh key={`b${count}`} ref={ref} args={[geo, mat, count]} frustumCulled={false} {...pick} />
    </group>
  )
}

export default function ChainScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.chain
  const front = useStore((st) => st.controls.chain.front)
  const rear = useStore((st) => st.controls.chain.rear)
  const slack = useStore((st) => st.controls.chain.slack)

  const rf = front * CHAIN.R_PER_TOOTH
  const rr = rear * CHAIN.R_PER_TOOTH
  const sag = (Math.max(slack, 8) - 8) * 0.011
  const curve = useMemo(() => chainLoop(rf, rr, sag), [rf, rr, sag])
  const sprockets = useMemo(() => ({ f: gearX(rf, front, 0.1, 0.14, 0.07), r: gearX(rr, rear, 0.08, 0.3, 0.07) }), [rf, rr, front, rear])
  useEffect(() => () => {
    sprockets.f.dispose()
    sprockets.r.dispose()
  }, [sprockets])

  const wheel = useRef()
  const frontSpin = useRef()
  useFrame(() => {
    wheel.current.rotation.x = s.rearAngle
    frontSpin.current.rotation.x = s.frontAngle
  })

  const swingLen = Math.hypot(R.z - (F.z + 0.6), R.y - F.y)
  const swingAng = Math.atan2(F.y - R.y, R.z - (F.z + 0.6))

  return (
    <Diorama
      props={[
        { type: 'can', position: [3.6, 0, -3.5], rotation: 1.2 },
        { type: 'bolts', position: [3.3, 0, 3.7] },
        { type: 'cone', position: [-3.8, 0, 3.7] },
        { type: 'grass', position: [-3.8, 0, -3.6] },
      ]}
    >
      {/* rear wheel + rear sprocket */}
      <group position={[0, R.y, R.z]}>
        <group ref={wheel}>
          <Part geometry={G.tyre} color={C.rubber} part="wheel" />
          <Part geometry={G.rim} color={C.charcoal} part="wheel" ow={2} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2
            return <Part key={i} geometry={G.spoke} color={C.charcoal} part="wheel" position={[0, 0.72 * Math.cos(a), 0.72 * Math.sin(a)]} rotation={[a, 0, 0]} ow={2} />
          })}
          <Part geometry={G.hub} color={C.steel} part="wheel" />
          <Part geometry={sprockets.r} color={C.mustard} part="rear" position={[CX, 0, 0]} ow={2.2} />
        </group>
        <Part geometry={G.axle} color={C.steelDark} part="adjuster" />
        <Part geometry={G.adjuster} color={C.red} part="adjuster" position={[0.75, 0, -0.05]} />
        <Part geometry={G.adjBolt} color={C.steel} part="adjuster" position={[0.75, 0, -0.45]} ow={1.6} />
        <Label part="wheel" text="REAR WHEEL" position={[0, -1.4, 0.9]} stem={14} />
        <Label part="rear" text="REAR SPROCKET" position={[CX, rr * 0.55, -rr * 0.55]} stem={34} />
        <Label part="adjuster" text="ADJUSTER" position={[0.85, 0.15, -0.2]} stem={28} />
      </group>

      {/* swingarm (pivot near the front sprocket) */}
      <group position={[0.3, F.y, F.z + 0.6]} rotation={[swingAng, 0, 0]}>
        <Part geometry={G.swingarm} color={C.blue} part="swingarm" position={[0, -0.05, swingLen / 2 - 0.1]} scale={[1, 1, swingLen / 4]} />
        <Part geometry={G.slider} color={C.white} part="guide" position={[0.17, 0.14, 0.85]} ow={2} />
        <Label part="guide" text="CHAIN SLIDER" position={[0.2, 0.2, 0.9]} stem={44} />
      </group>
      <Part geometry={G.pivot} color={C.steelDark} part="swingarm" position={[0.3, F.y, F.z + 0.6]} />
      <Label part="swingarm" text="SWINGARM" position={[0.35, F.y - 0.12, -0.2]} stem={12} />

      {/* engine case + front sprocket */}
      <Part geometry={G.caseStub} color={C.steel} position={[-0.3, F.y, F.z - 0.2]} />
      <group position={[0, F.y, F.z]}>
        <Part geometry={G.shaftStub} color={C.steel} position={[0.35, 0, 0]} />
        <group ref={frontSpin}>
          <Part geometry={sprockets.f} color={C.charcoal} part="front" position={[CX, 0, 0]} ow={2.2} />
        </group>
        <Label part="front" text="FRONT SPROCKET" position={[CX, rf + 0.1, -0.1]} stem={30} />
      </group>

      {/* chain */}
      <ChainLinks curve={curve} color={C.steelDark} strain={() => slack < 20} />
      <Label part="chain" text="CHAIN" position={[CX, (F.y + R.y) / 2 - 0.8, (F.z + R.z) / 2]} stem={12} />

      <Flow
        points={[
          [CX + 0.05, R.y + rr + 0.25, R.z - 0.3],
          [CX + 0.05, (R.y + rr + F.y + rf) / 2 + 0.25, (R.z + F.z) / 2],
          [CX + 0.05, F.y + rf + 0.25, F.z + 0.3],
        ].reverse()}
        color={FLOW.torque}
        speed={() => s.speeds.torque}
        arrows={3}
      />

      <ValueChip position={[CX, 4.6, -0.4]} caption="FINAL RATIO" get={() => `${s.ratio.toFixed(2)} : 1`} stem={10} />
      <ValueChip position={[0.2, 4.1, 1.55]} caption="ROAD SPEED" get={() => `${Math.round(s.speed)} km/h`} stem={10} />
      <ValueChip
        position={[CX, F.y - 0.9, -0.5]}
        caption="SLACK"
        get={() => `${Math.round(s.slack)} mm · ${slackStatus(s.slack)}`}
        tone={() => (slackStatus(s.slack) === 'GOOD' ? 'cool' : 'hot')}
        stem={10}
      />
    </Diorama>
  )
}
