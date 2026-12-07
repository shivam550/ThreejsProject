import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { cylX, cylY, cylZ, rbox, box, ringX, cone } from '../three/geo'
import { makeToonMaterial, makeOutlineMaterial, getOutlineGeometry } from '../three/toon'
import { C } from '../theme'
import { useStore } from '../store'
import { getBike } from './bikes'
import { computeBike, garage, stepMorph, snapTo, RIDE_SPEED } from './shape'
import { prefersReducedMotion } from '../reducedMotion'
import { audioGarage } from '../audio'

// ─────────────────────────────────────────────────────────────────────────────
// One parametric bike that springs from type to type. A driver (priority -1)
// steps the morph and the ride, then every piece reads the shared rig `F`.
// ─────────────────────────────────────────────────────────────────────────────

const Y = new THREE.Vector3(0, 1, 0)
const tv = new THREE.Vector3()
const F = {
  p: garage.cur,
  rig: computeBike(garage.cur),
  bike: getBike('commuter'),
  paint: new THREE.Color(),
  trim: new THREE.Color(),
  helmet: new THREE.Color(),
  ground: { y: 0, vy: 0, pitch: 0, lastGy: 0 },
  hop: 0,
  t: 0,
}

const p3 = (pt, x = 0) => [x, pt[1], pt[0]]
const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}

const paint = () => F.paint
const trim = () => F.trim
const helmetTint = () => F.helmet

// unit geometry, scaled per frame
const U = {
  cyl: cylY(1, 1, 14),
  box: rbox(1, 1, 1, 0.16),
  slab: rbox(1, 1, 1, 0.06),
  ball: new THREE.SphereGeometry(1, 18, 14),
  lamp: cylZ(1, 1, 20),
  // curved fender: an arc over the top-front of a unit wheel
  fender: new THREE.TorusGeometry(1, 0.09, 6, 28, 1.75).rotateY(Math.PI / 2).rotateX(1.05),
}

const SCENE_INFO = {
  city: { top: C.sand, label: 'CITY STREETS' },
  highway: { top: '#E8D2A6', label: 'OPEN HIGHWAY' },
  track: { top: '#A9CF8E', label: 'RACE TRACK' },
  gravel: { top: '#DCC59A', label: 'GRAVEL ROAD' },
  dirt: { top: '#D2A774', label: 'MOTOCROSS TRACK' },
}

// ── terrain: bumps and jumps that scroll under the bike ─────────────────────
const WRAP = 12
const TERRAIN = {
  gravel: [
    { z0: 1.5, len: 1.0, h: 0.13, kind: 'mound' },
    { z0: 5.5, len: 0.8, h: 0.1, kind: 'mound' },
    { z0: 9.0, len: 1.1, h: 0.15, kind: 'mound' },
  ],
  dirt: [{ z0: 3, len: 2.4, h: 0.55, kind: 'jump' }],
}
const wrapZ = (z, w = WRAP) => ((((z + w / 2) % w) + w) % w) - w / 2
function profile(item, u) {
  if (u < 0 || u > item.len) return 0
  if (item.kind === 'mound') return item.h * Math.sin((Math.PI * u) / item.len) ** 2
  // jump: steep face, short table, long landing
  if (u < 0.8) return item.h * smooth(u / 0.8) * 0.92 + item.h * 0.08 * (u / 0.8)
  if (u < 1.2) return item.h
  return item.h * (1 - smooth((u - 1.2) / 1.2))
}
const itemZ = (item) => wrapZ(item.z0 - garage.dist)
const itemEdge = (item, z) => smooth((4.75 - item.len / 2 - Math.abs(z + item.len / 2)) / 0.9)
function terrainH(scene, z) {
  let h = 0
  for (const it of TERRAIN[scene] || []) {
    const zi = itemZ(it)
    h += profile(it, z - zi) * itemEdge(it, zi)
  }
  return h
}

// ── driver ───────────────────────────────────────────────────────────────────
function Driver() {
  const reduced = prefersReducedMotion()
  useEffect(() => {
    snapTo(useStore.getState().bikeId)
    const b = getBike(useStore.getState().bikeId)
    F.paint.set(b.paint)
    F.trim.set(b.trim)
    F.helmet.set(b.accent)
  }, [])
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const { bikeId, garageRide } = useStore.getState()
    const bike = getBike(bikeId)
    F.t = clock.elapsedTime
    if (garage.id !== bikeId) {
      garage.id = bikeId
      garage.changedAt = F.t
    }
    F.bike = bike
    stepMorph(bike.shape, dt, reduced)
    F.p = garage.cur
    F.rig = computeBike(garage.cur)
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5)
    F.paint.lerp(tmpC.set(bike.paint), k)
    F.trim.lerp(tmpC.set(bike.trim), k)
    F.helmet.lerp(tmpC.set(bike.accent), k)

    // ride
    const want = garageRide ? RIDE_SPEED[bikeId] || 3 : 0
    garage.speed += (want - garage.speed) * (1 - Math.exp(-dt * 2.5))
    garage.dist += garage.speed * dt

    // terrain + airtime
    const G = F.ground
    const hf = terrainH(bike.scene, F.rig.front[0])
    const hr = terrainH(bike.scene, F.rig.rear[0])
    const gy = (hf + hr) / 2
    const gv = (gy - G.lastGy) / Math.max(dt, 1e-3)
    G.lastGy = gy
    G.vy -= 15 * dt
    G.y += G.vy * dt
    const grounded = G.y <= gy + 1e-3
    if (grounded) {
      G.y = gy
      G.vy = gv
    }
    const target = grounded ? Math.atan2(hf - hr, F.p.wb) : G.pitch * 0.98
    G.pitch += (target - G.pitch) * (1 - Math.exp(-dt * 14))

    // hop when the bike changes type
    const since = F.t - garage.changedAt
    F.hop = !reduced && since < 0.6 ? Math.sin((since / 0.6) * Math.PI) * 0.5 : 0

    audioGarage(bike, garage.speed, since < 0.05)
  }, -1)
  return null
}
const tmpC = new THREE.Color()

// ── building blocks ──────────────────────────────────────────────────────────
function placeStrut(obj, a, b, sx, sz = sx) {
  tv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const L = tv.length() || 1e-4
  obj.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  obj.quaternion.setFromUnitVectors(Y, tv.divideScalar(L))
  obj.scale.set(sx, L, sz)
}

/** Cylinder (or box) stretched between two moving points. */
function Strut({ a, b, r = 0.05, d, geo = U.cyl, show, ...rest }) {
  const ref = useRef()
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const w = show ? show(F) : 1
    g.visible = w > 0.03
    if (!g.visible) return
    const rr = (typeof r === 'function' ? r(F) : r) * Math.min(1, w)
    const dd = d === undefined ? rr : (typeof d === 'function' ? d(F) : d) * Math.min(1, w)
    placeStrut(g, a(F), b(F), rr, dd)
  })
  return <Part ref={ref} geometry={geo} {...rest} />
}

/** A shape placed and scaled every frame: get(F) → { p, s, r }. */
function Block({ get, geo = U.box, ...rest }) {
  const ref = useRef()
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const o = get(F)
    const s = o.s
    g.visible = s[0] > 0.01 && s[1] > 0.01 && s[2] > 0.01
    if (!g.visible) return
    g.position.set(o.p[0], o.p[1], o.p[2])
    g.rotation.set(o.r?.[0] || 0, o.r?.[1] || 0, o.r?.[2] || 0)
    g.scale.set(s[0], s[1], s[2])
  })
  return <Part ref={ref} geometry={geo} {...rest} />
}

/** Empty group that follows a rig point (for labels). */
function Anchor({ get, children }) {
  const ref = useRef()
  useFrame(() => {
    const p = get(F)
    ref.current?.position.set(p[0], p[1], p[2])
  })
  return <group ref={ref}>{children}</group>
}

// ── wheels ───────────────────────────────────────────────────────────────────
const WG = (() => {
  const spokes = mergeGeometries(
    Array.from({ length: 6 }, (_, i) => box(0.07, 0.5, 0.05).translate(0, 0.32, 0).rotateX((i / 6) * Math.PI * 2)),
  )
  return {
    tyre: new THREE.TorusGeometry(0.76, 0.24, 14, 44).rotateY(Math.PI / 2),
    rim: ringX(0.5, 0.58, 0.3),
    hub: cylX(0.13, 0.46, 14),
    spokes,
    disc: ringX(0.16, 0.4, 0.04),
    knob: box(0.95, 0.1, 0.13),
  }
})()

function Knobs() {
  const N = 26
  const mesh = useRef()
  const omesh = useRef()
  const last = useRef(-1)
  const mat = useMemo(() => makeToonMaterial(C.rubber), [])
  const omat = useMemo(() => makeOutlineMaterial(2), [])
  const ogeo = useMemo(() => getOutlineGeometry(WG.knob), [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const scl = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const k = clamp01(F.p.knobby)
    if (Math.abs(k - last.current) < 0.005) return
    last.current = k
    const vis = k > 0.03
    mesh.current.visible = omesh.current.visible = vis
    if (!vis) return
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2
      q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), a)
      pos.set(i % 2 ? 0.12 : -0.12, Math.cos(a) * 0.98, Math.sin(a) * 0.98)
      scl.set(0.5 * k, k, k)
      m4.compose(pos, q, scl)
      mesh.current.setMatrixAt(i, m4)
      omesh.current.setMatrixAt(i, m4)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    omesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={mesh} args={[WG.knob, mat, N]} />
      <instancedMesh ref={omesh} args={[ogeo, omat, N]} />
    </group>
  )
}

function Wheel({ front }) {
  const root = useRef()
  const spin = useRef()
  useFrame(() => {
    const p = F.p
    const R = front ? p.rf : p.rr
    const w = front ? p.tf : p.tr
    const ax = front ? F.rig.front : F.rig.rear
    root.current.position.set(0, ax[1], ax[0])
    root.current.scale.set(w / 0.48, R, R)
    spin.current.rotation.x = garage.dist / R
  })
  return (
    <group ref={root}>
      <group ref={spin}>
        <Part geometry={WG.tyre} color={C.rubber} part="wheels" />
        <Part geometry={WG.rim} color={C.charcoal} part="wheels" ow={2} />
        <Part geometry={WG.spokes} color={C.steel} part="wheels" outline={false} />
        <Part geometry={WG.hub} color={C.steel} part="wheels" ow={2} />
        {front && <Part geometry={WG.disc} color={C.steelDark} part="wheels" position={[0.3, 0, 0]} ow={2} />}
        <Knobs />
      </group>
    </group>
  )
}

// ── engines ──────────────────────────────────────────────────────────────────
const EG = (() => {
  const fins = (r, h, n) =>
    mergeGeometries([
      cylY(r, h, 16),
      ...Array.from({ length: n }, (_, i) => cylY(r * 1.35, 0.03, 16).translate(0, -h / 2 + ((i + 0.5) / n) * h, 0)),
    ])
  return {
    finned: fins(0.15, 0.46, 5),
    finnedSmall: fins(0.13, 0.4, 4),
    cleaner: cylX(0.2, 0.08, 20),
    radiator: rbox(0.6, 0.5, 0.06, 0.03),
    stripe: box(0.04, 0.08, 0.6),
    motor: cylX(0.24, 0.3, 20),
  }
})()

const ENGINE_COL = C.steel

function EngineVariant({ k, children, at }) {
  const ref = useRef()
  useFrame(() => {
    const w = Math.max(0, F.p[k])
    const g = ref.current
    g.visible = w > 0.03
    const s = Math.min(1.15, w)
    g.scale.setScalar(Math.max(s, 0.001))
    if (at) {
      const p = at(F)
      g.position.set(p[0], p[1], p[2])
    }
  })
  return <group ref={ref}>{children}</group>
}

function Engines() {
  const root = useRef()
  useFrame(() => {
    const e = F.rig.engine
    root.current.position.set(0, e[1], e[0])
  })
  const E = { part: 'engine' }
  return (
    <>
      <group ref={root}>
        <EngineVariant k="eFour">
          <Part geometry={U.box} color={ENGINE_COL} {...E} position={[0, -0.12, 0]} scale={[0.7, 0.42, 0.75]} />
          <Part geometry={U.box} color={ENGINE_COL} {...E} position={[0, 0.22, 0.12]} rotation={[0.35, 0, 0]} scale={[0.66, 0.4, 0.4]} />
          <Part geometry={U.box} color={C.charcoal} {...E} position={[0, 0.44, 0.2]} rotation={[0.35, 0, 0]} scale={[0.6, 0.12, 0.34]} />
          <Part geometry={EG.radiator} color={C.charcoal} {...E} position={[0, 0.2, 0.5]} rotation={[0.25, 0, 0]} />
        </EngineVariant>
        <EngineVariant k="eTwin">
          <Part geometry={U.box} color={ENGINE_COL} {...E} position={[0, -0.12, 0]} scale={[0.58, 0.42, 0.7]} />
          <Part geometry={U.box} color={ENGINE_COL} {...E} position={[0, 0.24, 0.1]} rotation={[0.2, 0, 0]} scale={[0.52, 0.42, 0.36]} />
          <Part geometry={U.box} color={C.charcoal} {...E} position={[0, 0.48, 0.15]} rotation={[0.2, 0, 0]} scale={[0.5, 0.12, 0.32]} />
        </EngineVariant>
        <EngineVariant k="eVtwin">
          <Part geometry={U.box} color={C.steelDark} {...E} position={[0, -0.14, 0]} scale={[0.44, 0.44, 0.72]} />
          <Part geometry={EG.finned} color={ENGINE_COL} {...E} position={[0, 0.25, 0.2]} rotation={[0.55, 0, 0]} />
          <Part geometry={EG.finned} color={ENGINE_COL} {...E} position={[0, 0.25, -0.2]} rotation={[-0.55, 0, 0]} />
          <Part geometry={EG.cleaner} color={C.steel} {...E} position={[0.3, 0.2, 0]} />
        </EngineVariant>
        <EngineVariant k="eSingle">
          <Part geometry={U.box} color={C.steelDark} {...E} position={[0, -0.12, -0.02]} scale={[0.4, 0.42, 0.6]} />
          <Part geometry={EG.finnedSmall} color={ENGINE_COL} {...E} position={[0, 0.24, 0.1]} rotation={[0.28, 0, 0]} />
          <Part geometry={U.box} color={C.charcoal} {...E} position={[0, 0.47, 0.16]} rotation={[0.28, 0, 0]} scale={[0.3, 0.1, 0.3]} />
        </EngineVariant>
        <EngineVariant k="eElec">
          <Part geometry={U.box} color={C.charcoal} {...E} position={[0, 0.05, 0.08]} scale={[0.52, 0.66, 0.85]} />
          <Part geometry={EG.stripe} color={C.mint} {...E} position={[0.27, 0.12, 0.08]} outline={false} />
          <Part geometry={EG.motor} color={C.steel} {...E} position={[0, -0.22, -0.42]} />
        </EngineVariant>
      </group>
      {/* scooter: engine + CVT swing with the rear wheel */}
      <EngineVariant k="eScoot" at={(f) => [0.18, f.p.rr + 0.04, f.rig.rear[0] + 0.5]}>
        <Part geometry={U.box} color={ENGINE_COL} {...E} scale={[0.24, 0.32, 0.95]} />
        <Part geometry={U.box} color={C.steelDark} {...E} position={[-0.22, -0.02, 0.32]} scale={[0.3, 0.3, 0.38]} />
      </EngineVariant>
    </>
  )
}

// ── the bike ─────────────────────────────────────────────────────────────────
function Bike() {
  const root = useRef()
  useFrame(() => {
    root.current.position.y = F.ground.y + F.hop
    root.current.rotation.x = -F.ground.pitch
  })
  const showRider = useStore((s) => s.showRider)

  const side = (pt, x) => p3(pt, x)
  const fw = 0.2 // fork half-spacing

  return (
    <group ref={root}>
      <Wheel front />
      <Wheel />
      <Engines />

      {/* frame */}
      <Strut a={(f) => p3(f.rig.headTop)} b={(f) => p3([f.rig.pivot[0], f.rig.pivot[1] + 0.3])} r={0.075} color={C.charcoal} tint={trim} />
      <Strut a={(f) => p3(f.rig.headBot)} b={(f) => p3([f.rig.engine[0] + 0.38, f.rig.engine[1] - 0.2])} r={0.05} color={C.charcoal} show={(f) => 1 - f.p.step} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Strut a={(f) => side([f.rig.pivot[0], f.rig.pivot[1] + 0.3], s * 0.18)} b={(f) => side(f.rig.tailStart, s * 0.16)} r={0.035} color={C.charcoal} />
          {/* swingarm */}
          <Strut a={(f) => side(f.rig.pivot, s * 0.2)} b={(f) => side(f.rig.rear, s * 0.2)} r={0.055} color={C.steelDark} show={(f) => 1 - f.p.eScoot * 0.9} />
          {/* rear shocks */}
          <Strut
            part="seat"
            a={(f) => side([lerpN(f.rig.pivot[0], f.rig.rear[0], 0.62), lerpN(f.rig.pivot[1], f.rig.rear[1], 0.62)], s * 0.24)}
            b={(f) => side([f.p.seatZ - 0.2, f.p.seatY - 0.16], s * 0.22)}
            r={0.055}
            color={C.mustard}
          />
          {/* fork legs */}
          <Strut part="seat" a={(f) => side(f.rig.headTop, s * fw)} b={(f) => side(f.rig.front, s * fw)} r={0.055} color={C.steel} />
          <Strut part="seat" a={(f) => side(lerpP(f.rig.headTop, f.rig.front, 0.55), s * fw)} b={(f) => side(f.rig.front, s * fw)} r={0.075} color={C.charcoal} />
        </group>
      ))}
      <Block get={(f) => ({ p: p3(f.rig.headTop), s: [0.56, 0.08, 0.24], r: [-f.rig.rake, 0, 0] })} color={C.charcoal} part="bars" />

      {/* handlebars */}
      <Strut part="bars" a={(f) => side(f.rig.headTop, 0.12)} b={(f) => side(f.rig.grip, 0.14)} r={0.04} color={C.steel} />
      <Strut part="bars" a={(f) => side(f.rig.headTop, -0.12)} b={(f) => side(f.rig.grip, -0.14)} r={0.04} color={C.steel} />
      <Strut part="bars" a={(f) => side(f.rig.grip, -f.p.barW)} b={(f) => side(f.rig.grip, f.p.barW)} r={0.04} color={C.steel} />
      {[-1, 1].map((s) => (
        <Strut key={s} part="bars" a={(f) => side(f.rig.grip, s * (f.p.barW - 0.2))} b={(f) => side(f.rig.grip, s * (f.p.barW + 0.02))} r={0.065} color={C.rubber} />
      ))}

      {/* bodywork */}
      <Block part="body" tint={paint} color={C.red} get={(f) => ({ p: p3(f.rig.tank), s: [0.6, f.p.tankH, f.p.tankLen], r: [-f.rig.tankTilt, 0, 0] })} />
      <Block part="body" tint={paint} color={C.red} get={(f) => ({ p: p3(f.rig.tail), s: [0.42 * (1 - f.p.step * 0.2), 0.2, f.p.tailLen], r: [f.rig.tailAng, 0, 0] })} />
      <Block
        part="body"
        tint={trim}
        color={C.charcoal}
        get={(f) => ({ p: p3([f.p.seatZ + 0.05, (f.p.seatY + f.rig.pivot[1]) / 2 + 0.05]), s: [0.46, Math.max(0.05, f.p.seatY - f.rig.pivot[1] - 0.2), 0.5], r: [0, 0, 0] })}
      />
      {/* front fender: low hugger or high "beak" */}
      <Block
        part="body"
        tint={trim}
        color={C.white}
        geo={U.fender}
        get={(f) => {
          const k = 1 - f.p.highFender
          const R = f.p.rf * 1.13
          return { p: p3(f.rig.front), s: [((f.p.tf + 0.1) / 0.18) * k, R * k, R * k] }
        }}
      />
      <Block
        part="body"
        tint={trim}
        color={C.white}
        geo={U.fender}
        get={(f) => {
          const k = 1 - f.p.highFender
          const R = f.p.rr * 1.13
          return { p: p3(f.rig.rear), s: [((f.p.tr + 0.1) / 0.18) * k, R * k, R * k], r: [-0.55, 0, 0] }
        }}
      />
      <Block
        part="body"
        tint={trim}
        color={C.white}
        get={(f) => {
          const k = f.p.highFender
          return { p: p3([f.rig.headBot[0] + 0.3, f.rig.headBot[1] - 0.12]), s: [0.26 * k, 0.06 * k, 0.95 * k], r: [-0.22, 0, 0] }
        }}
      />
      {/* fairing, belly pan, screen, headlights */}
      <Block
        part="body"
        tint={paint}
        color={C.red}
        get={(f) => {
          const k = f.p.fairing
          return { p: p3([f.rig.headTop[0] + 0.06, f.rig.headTop[1] - 0.36]), s: [0.78 * k, 0.8 * k, 0.78 * k], r: [-f.rig.rake * 0.9, 0, 0] }
        }}
      />
      <Block
        part="body"
        tint={paint}
        color={C.red}
        get={(f) => {
          const k = clamp01((f.p.fairing - 0.5) * 2)
          return { p: p3([f.rig.engine[0] + 0.12, f.rig.engine[1] - 0.06]), s: [0.76 * k, 0.6 * k, 1.05 * k] }
        }}
      />
      <Block
        part="body"
        color={C.mustard}
        geo={U.slab}
        get={(f) => {
          const k = f.p.fairing * (1 - f.p.lamp)
          return { p: p3([f.rig.headTop[0] + 0.42, f.rig.headTop[1] - 0.3]), s: [0.5 * k, 0.14 * k, 0.08 * k], r: [-f.rig.rake * 0.9, 0, 0] }
        }}
      />
      <Block
        part="body"
        color={C.sky}
        opacity={0.75}
        geo={U.slab}
        get={(f) => {
          const k = clamp01(f.p.screen * 3)
          const h = 0.18 + 0.62 * f.p.screen
          const base = [f.rig.headTop[0] + 0.2, f.rig.headTop[1] + 0.02]
          const ang = 0.5
          return { p: p3([base[0] - Math.sin(ang) * h * 0.5, base[1] + Math.cos(ang) * h * 0.5]), s: [0.5 * k, h * k, 0.035 * k], r: [-ang, 0, 0] }
        }}
      />
      <Block
        part="body"
        color={C.mustard}
        geo={U.lamp}
        get={(f) => {
          const k = clamp01(f.p.lamp - f.p.fairing)
          return { p: p3([f.rig.headTop[0] + 0.2, f.rig.headTop[1] - 0.16]), s: [0.17 * k, 0.17 * k, 0.16 * k] }
        }}
      />
      {/* luggage */}
      {[-1, 1].map((s) => (
        <Block
          key={s}
          part="body"
          tint={trim}
          color={C.charcoal}
          get={(f) => {
            const k = f.p.luggage
            return { p: [s * 0.48, f.p.seatY - 0.42, f.rig.seatRear - 0.1], s: [0.3 * k, 0.55 * k, 0.75 * k] }
          }}
        />
      ))}
      <Block part="body" tint={trim} color={C.charcoal} get={(f) => ({ p: p3([f.rig.tailEnd[0] + 0.25, f.rig.tailEnd[1] + 0.26]), s: [0.55, 0.42, 0.5].map((v) => v * f.p.topbox) })} />
      {/* scooter: floorboard, leg shield, rear body */}
      <Block part="body" tint={trim} color={C.white} get={(f) => ({ p: p3([0.1, 0.48]), s: [0.52, 0.09, 0.95].map((v) => v * f.p.step) })} />
      <Block
        part="body"
        tint={paint}
        color={C.sky}
        get={(f) => {
          const k = f.p.step
          const top = f.rig.headTop
          const h = top[1] - 0.45
          return { p: p3([top[0] - 0.3 + Math.sin(f.rig.rake * 0.8) * h * 0.5, 0.42 + h / 2]), s: [0.78 * k, h * k, 0.18 * k], r: [-f.rig.rake * 0.8, 0, 0] }
        }}
      />
      <Block part="body" tint={paint} color={C.sky} get={(f) => ({ p: p3([f.p.seatZ - 0.1, f.p.seatY - 0.36]), s: [0.62, 0.5, f.p.seatLen + 0.25].map((v) => v * f.p.step) })} />
      {/* grab rail */}
      <Block part="seat" color={C.steel} geo={U.slab} get={(f) => ({ p: p3([f.rig.seatRear - 0.02, f.p.seatY + 0.02]), s: [0.48, 0.05, 0.22].map((v) => v * f.p.grab) })} />

      {/* seat */}
      <Block part="seat" color={C.charcoal} get={(f) => ({ p: p3([f.p.seatZ, f.p.seatY - 0.08]), s: [0.5, 0.17, f.p.seatLen] })} />

      {/* exhaust */}
      <Strut part="engine" a={(f) => side(f.rig.ex0, 0.12)} b={(f) => side(f.rig.ex1, 0.16)} r={0.05} color={C.steelDark} show={(f) => f.p.exhaust * (1 - f.p.eScoot)} />
      <Strut part="engine" a={(f) => side(f.rig.ex1, 0.16)} b={(f) => side(f.rig.ex2, 0.34)} r={0.05} color={C.steelDark} show={(f) => f.p.exhaust * (1 - f.p.eScoot)} />
      <Strut part="engine" a={(f) => side(f.rig.ex2, 0.34)} b={(f) => side(f.rig.ex3, 0.36)} r={0.1} color={C.steel} show={(f) => f.p.exhaust} />

      {showRider && <Rider />}

      {/* labels */}
      <Anchor get={(f) => p3([f.rig.helmet[0], f.rig.helmet[1] + 0.3])}>
        {showRider && <Label part="rider" text="RIDING POSITION" stem={30} />}
      </Anchor>
      <Anchor get={(f) => p3(f.rig.grip, -f.p.barW)}>
        <Label part="bars" text="HANDLEBARS" stem={26} />
      </Anchor>
      <Anchor get={(f) => [0.35, f.rig.engine[1] - 0.1, f.rig.engine[0]]}>
        <Label part="engine" text="ENGINE" stem={14} />
      </Anchor>
      <Anchor get={(f) => [0.3, f.p.rr * 0.55, f.rig.rear[0] - f.p.rr * 0.75]}>
        <Label part="wheels" text="WHEELS & TYRES" stem={12} />
      </Anchor>
      <Anchor get={(f) => [0.2, f.rig.headTop[1] - 0.25, f.rig.headTop[0] + 0.3]}>
        <Label part="body" text="BODYWORK" stem={16} />
      </Anchor>
      <Anchor get={(f) => [0, f.rig.tailEnd[1] + 0.12, f.rig.tailEnd[0]]}>
        <Label part="seat" text="SEAT & SUSPENSION" stem={6} />
      </Anchor>
    </group>
  )
}
const lerpN = (a, b, t) => a + (b - a) * t
const lerpP = (a, b, t) => [lerpN(a[0], b[0], t), lerpN(a[1], b[1], t)]

const JACKET = C.blue
const PANTS = C.charcoal

function Rider() {
  const R = { part: 'rider' }
  const sh = (f, s) => p3(f.rig.shoulder, s * 0.24)
  return (
    <group>
      <Strut {...R} geo={U.box} a={(f) => p3(f.rig.hip)} b={(f) => p3(f.rig.shoulder)} r={0.5} d={0.34} color={JACKET} />
      <Block {...R} geo={U.ball} tint={helmetTint} color={C.white} get={(f) => ({ p: p3(f.rig.helmet), s: [0.25, 0.25, 0.25] })} />
      <Block
        {...R}
        geo={U.slab}
        color={C.charcoal}
        outline={false}
        get={(f) => ({ p: p3([f.rig.helmet[0] + 0.2, f.rig.helmet[1] + 0.01]), s: [0.3, 0.1, 0.1], r: [-f.p.lean * 0.5, 0, 0] })}
      />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Strut {...R} a={(f) => sh(f, s)} b={(f) => p3(f.rig.elbow, s * 0.36)} r={0.075} color={JACKET} />
          <Strut {...R} a={(f) => p3(f.rig.elbow, s * 0.36)} b={(f) => p3(f.rig.grip, s * (f.p.barW - 0.12))} r={0.065} color={JACKET} />
          <Strut {...R} a={(f) => p3(f.rig.hip, s * 0.17)} b={(f) => p3(f.rig.knee, s * 0.3)} r={0.095} color={PANTS} />
          <Strut {...R} a={(f) => p3(f.rig.knee, s * 0.3)} b={(f) => p3(f.rig.peg, s * 0.33)} r={0.08} color={PANTS} />
          <Block {...R} color={C.ink} get={(f) => ({ p: p3([f.rig.peg[0] + 0.06, f.rig.peg[1] - 0.02], s * 0.33), s: [0.14, 0.14, 0.3] })} />
          <Block {...R} geo={U.ball} color={C.ink} get={(f) => ({ p: p3(f.rig.grip, s * (f.p.barW - 0.12)), s: [0.08, 0.08, 0.08] })} />
        </group>
      ))}
    </group>
  )
}

// ── "poof" when the bike changes type ───────────────────────────────────────
function Poof() {
  const N = 10
  const refs = useRef([])
  const mats = useMemo(() => Array.from({ length: N }, () => makeToonMaterial(C.white, { opacity: 0.99 })), [])
  const geo = useMemo(() => new THREE.SphereGeometry(0.28, 12, 10), [])
  useFrame(() => {
    const t = (F.t - garage.changedAt) / 0.7
    refs.current.forEach((m, i) => {
      if (!m) return
      const on = t >= 0 && t < 1 && !prefersReducedMotion()
      m.visible = on
      if (!on) return
      const a = (i / N) * Math.PI * 2
      const r = 1.2 + t * 1.6
      m.position.set(Math.cos(a) * r * 0.55, 0.2 + t * 0.35 + (i % 2) * 0.1, Math.sin(a) * r)
      m.scale.setScalar(0.6 + t * 0.9)
      mats[i].opacity = 0.9 * (1 - t)
    })
  })
  return mats.map((m, i) => <mesh key={i} ref={(el) => (refs.current[i] = el)} geometry={geo} material={m} visible={false} />)
}

// ── ground, decor and props ─────────────────────────────────────────────────
const DG = {
  road: box(2.9, 0.05, 9.3),
  dash: box(0.1, 0.02, 0.7),
  stripe: box(0.36, 0.02, 0.5),
  kerb: box(0.32, 0.08, 0.78),
  edge: box(0.07, 0.02, 9.3),
  walk: box(1.6, 0.14, 9.3),
  path: box(2.5, 0.03, 9.3),
  post: cylY(0.05, 1.6, 8),
  lampHead: rbox(0.5, 0.1, 0.18, 0.04),
  reflector: rbox(0.1, 0.42, 0.1, 0.03),
  reflTop: box(0.11, 0.08, 0.11),
  rock: new THREE.DodecahedronGeometry(0.2, 0),
  mound: new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
}

function Scroll({ z0, x = 0, period = 9.6, children, sink = 0 }) {
  const ref = useRef()
  useFrame(() => {
    const z = wrapZ(z0 - garage.dist, period)
    const e = smooth((4.5 - Math.abs(z)) / 0.6)
    const g = ref.current
    g.position.set(x, -sink * (1 - e), z)
    g.scale.setScalar(Math.max(e, 0.001))
    g.visible = e > 0.01
  })
  return <group ref={ref}>{children}</group>
}

function TerrainMesh({ item, color }) {
  const ref = useRef()
  const geo = useMemo(() => {
    if (item.kind === 'mound') return null
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    for (let i = 0; i <= 40; i++) {
      const u = (i / 40) * item.len
      s.lineTo(u, profile(item, u))
    }
    s.lineTo(item.len, 0)
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false })
    g.rotateY(-Math.PI / 2)
    g.translate(1.2, 0, 0)
    return g
  }, [item])
  useFrame(() => {
    const z = itemZ(item)
    const e = itemEdge(item, z)
    const g = ref.current
    g.visible = e > 0.01
    g.position.z = z
    g.scale.y = Math.max(e, 0.001)
  })
  return (
    <group ref={ref}>
      {item.kind === 'mound' ? (
        <Part geometry={DG.mound} color={color} position={[0, 0, item.len / 2]} scale={[1.1, item.h * 1.6, item.len / 2]} />
      ) : (
        <Part geometry={geo} color={color} />
      )}
    </group>
  )
}

function Ground({ scene }) {
  const pop = useRef()
  const t = useRef(prefersReducedMotion() ? 1 : 0)
  useFrame((_, dt) => {
    if (t.current >= 1) return
    t.current = Math.min(1, t.current + dt * 3)
    const k = 1 - Math.pow(1 - t.current, 3)
    pop.current.scale.set(1, Math.max(k, 0.01), 1)
  })
  const dashes = (color) => [0, 1, 2, 3, 4].map((i) => (
    <Scroll key={`d${i}`} z0={i * 1.92}>
      <Part geometry={DG.dash} color={color} outline={false} position={[0, 0.06, 0]} />
    </Scroll>
  ))
  let body = null
  if (scene === 'city')
    body = (
      <>
        <Part geometry={DG.road} color={C.asphalt} position={[0, 0.025, 0]} ow={2} />
        <Part geometry={DG.walk} color="#D8CDB8" position={[-2.3, 0.07, 0]} ow={2} />
        <Part geometry={DG.walk} color="#D8CDB8" position={[2.3, 0.07, 0]} ow={2} />
        {dashes(C.white)}
        <Scroll z0={4.5}>
          {[-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].map((x) => (
            <Part key={x} geometry={DG.stripe} color={C.white} outline={false} position={[x, 0.06, 0]} />
          ))}
        </Scroll>
        {[0, 4.8].map((z0) => (
          <Scroll key={z0} z0={z0 + 1} x={2.6}>
            <Part geometry={DG.post} color={C.charcoal} position={[0, 0.94, 0]} ow={2} />
            <Part geometry={DG.lampHead} color={C.charcoal} position={[-0.2, 1.74, 0]} ow={2} />
            <Part geometry={DG.reflTop} color={C.mustard} position={[-0.36, 1.68, 0]} outline={false} />
          </Scroll>
        ))}
      </>
    )
  if (scene === 'highway')
    body = (
      <>
        <Part geometry={DG.road} color={C.asphalt} position={[0, 0.025, 0]} ow={2} />
        <Part geometry={DG.edge} color={C.white} position={[-1.3, 0.06, 0]} outline={false} />
        <Part geometry={DG.edge} color={C.white} position={[1.3, 0.06, 0]} outline={false} />
        {dashes(C.mustard)}
        {[0, 2.4, 4.8, 7.2].map((z0, i) => (
          <Scroll key={z0} z0={z0} x={i % 2 ? -1.85 : 1.85}>
            <Part geometry={DG.reflector} color={C.white} position={[0, 0.21, 0]} ow={2} />
            <Part geometry={DG.reflTop} color={C.orange} position={[0, 0.36, 0]} outline={false} />
          </Scroll>
        ))}
      </>
    )
  if (scene === 'track')
    body = (
      <>
        <Part geometry={DG.road} color={C.asphalt} position={[0, 0.025, 0]} ow={2} />
        <Part geometry={DG.edge} color={C.white} position={[-1.25, 0.06, 0]} outline={false} />
        <Part geometry={DG.edge} color={C.white} position={[1.25, 0.06, 0]} outline={false} />
        {[-1, 1].flatMap((s) =>
          Array.from({ length: 12 }, (_, i) => (
            <Scroll key={`${s}${i}`} z0={i * 0.8} x={s * 1.62}>
              <Part geometry={DG.kerb} color={i % 2 ? C.white : C.red} position={[0, 0.04, 0]} ow={2} />
            </Scroll>
          )),
        )}
      </>
    )
  if (scene === 'gravel' || scene === 'dirt') {
    const pathCol = scene === 'gravel' ? '#C9A26E' : '#B4834E'
    body = (
      <>
        <Part geometry={DG.path} color={pathCol} position={[0, 0.015, 0]} outline={false} />
        {(TERRAIN[scene] || []).map((it, i) => (
          <TerrainMesh key={i} item={it} color={scene === 'dirt' ? '#E0B47C' : pathCol} />
        ))}
        {[
          [-1.8, 0.5],
          [2.1, 2.2],
          [-2.4, 3.9],
          [1.9, 5.6],
          [-2.0, 7.3],
          [2.5, 8.6],
        ].map(([x, z0], i) => (
          <Scroll key={i} z0={z0} x={x}>
            <Part geometry={DG.rock} color={i % 2 ? C.steelDark : C.steel} position={[0, 0.12, 0]} rotation={[i, i * 2, 0]} scale={0.8 + (i % 3) * 0.25} ow={2} />
          </Scroll>
        ))}
      </>
    )
  }
  return <group ref={pop}>{body}</group>
}

const PG = {
  pole: cylY(0.04, 1.9, 8),
  flag: box(0.02, 0.4, 0.6),
  awning: box(1.1, 0.06, 0.8),
  stall: rbox(1.0, 0.65, 0.6, 0.06),
  cup: cylY(0.06, 0.1, 10, 0.05),
  lights: rbox(0.26, 0.7, 0.22, 0.06),
  bulb: cylZ(0.07, 0.05, 12),
  hydrant: cylY(0.14, 0.45, 14),
  cap: new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  cactus: new THREE.CapsuleGeometry(0.16, 0.8, 6, 10),
  arm: new THREE.CapsuleGeometry(0.1, 0.32, 6, 8),
  sign: rbox(0.7, 0.45, 0.06, 0.04),
  tent: cone(0.75, 0.9, 4),
  charger: rbox(0.36, 0.95, 0.24, 0.06),
  screen: box(0.22, 0.18, 0.02),
  table: cylY(0.32, 0.05, 16),
  umbrella: cone(0.75, 0.32, 12),
  cone: cone(0.18, 0.46),
  coneBase: box(0.42, 0.05, 0.42),
  rock: new THREE.DodecahedronGeometry(0.35, 0),
  tyre: new THREE.TorusGeometry(0.34, 0.13, 10, 24).rotateX(Math.PI / 2),
}

function PropItem({ kind, position, rot = 0 }) {
  const ref = useRef()
  const t = useRef(prefersReducedMotion() ? 1 : 0)
  useFrame((_, dt) => {
    if (t.current >= 1) return
    t.current = Math.min(1, t.current + dt * 2.6)
    const x = t.current
    const k = 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2) // back-out
    ref.current.scale.setScalar(Math.max(0.001, k))
  })
  let el = null
  switch (kind) {
    case 'cones':
      el = [[0, 0], [0.55, 0.45], [-0.3, 0.7]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Part geometry={PG.coneBase} color={C.orange} position={[0, 0.025, 0]} ow={2} />
          <Part geometry={PG.cone} color={C.orange} position={[0, 0.27, 0]} ow={2} />
        </group>
      ))
      break
    case 'flag':
      el = (
        <>
          <Part geometry={PG.pole} color={C.steel} position={[0, 0.95, 0]} ow={2} />
          <Part geometry={PG.flag} color={C.white} position={[0, 1.65, 0.32]} />
          {[0, 1].map((r) =>
            [0, 1, 2].map((c) => (r + c) % 2 === 0 && <Part key={`${r}${c}`} geometry={box(0.03, 0.2, 0.2)} color={C.ink} outline={false} position={[0, 1.75 - r * 0.2, 0.12 + c * 0.2]} />),
          )}
        </>
      )
      break
    case 'tea':
      el = (
        <>
          <Part geometry={PG.stall} color={C.red} position={[0, 0.33, 0]} />
          <Part geometry={PG.pole} color={C.steel} position={[-0.45, 0.95, 0.35]} scale={[1, 0.6, 1]} ow={2} />
          <Part geometry={PG.pole} color={C.steel} position={[0.45, 0.95, 0.35]} scale={[1, 0.6, 1]} ow={2} />
          <Part geometry={PG.awning} color={C.mustard} position={[0, 1.33, 0.05]} rotation={[0.15, 0, 0]} />
          <Part geometry={PG.cup} color={C.white} position={[0.2, 0.72, 0.1]} ow={2} />
          <Part geometry={PG.cup} color={C.white} position={[-0.15, 0.72, 0.05]} ow={2} />
        </>
      )
      break
    case 'signal':
      el = (
        <>
          <Part geometry={PG.pole} color={C.charcoal} position={[0, 0.95, 0]} ow={2} />
          <Part geometry={PG.lights} color={C.charcoal} position={[0, 1.6, 0.05]} />
          {[C.red, C.mustard, C.green].map((c, i) => (
            <Part key={i} geometry={PG.bulb} color={c} position={[0, 1.82 - i * 0.22, 0.17]} outline={false} />
          ))}
        </>
      )
      break
    case 'hydrant':
      el = (
        <>
          <Part geometry={PG.hydrant} color={C.red} position={[0, 0.23, 0]} />
          <Part geometry={PG.cap} color={C.red} position={[0, 0.45, 0]} />
          <Part geometry={cylX(0.06, 0.4, 10)} color={C.red} position={[0, 0.28, 0]} />
        </>
      )
      break
    case 'cactus':
      el = (
        <>
          <Part geometry={PG.cactus} color={C.green} position={[0, 0.56, 0]} />
          <Part geometry={PG.arm} color={C.green} position={[0.22, 0.72, 0]} rotation={[0, 0, -0.5]} />
          <Part geometry={PG.arm} color={C.green} position={[-0.2, 0.55, 0]} rotation={[0, 0, 0.6]} />
        </>
      )
      break
    case 'sign':
      el = (
        <>
          <Part geometry={PG.pole} color={C.steel} position={[0, 0.7, 0]} scale={[1, 0.74, 1]} ow={2} />
          <Part geometry={PG.sign} color={C.teal} position={[0, 1.35, 0.05]} />
          <Part geometry={box(0.5, 0.05, 0.02)} color={C.white} position={[0, 1.4, 0.09]} outline={false} />
          <Part geometry={box(0.36, 0.05, 0.02)} color={C.white} position={[0, 1.28, 0.09]} outline={false} />
        </>
      )
      break
    case 'rocks':
      el = (
        <>
          <Part geometry={PG.rock} color={C.steelDark} position={[0, 0.25, 0]} />
          <Part geometry={PG.rock} color={C.steel} position={[0.45, 0.15, 0.3]} scale={0.6} />
        </>
      )
      break
    case 'tent':
      el = <Part geometry={PG.tent} color={C.orange} position={[0, 0.45, 0]} rotation={[0, Math.PI / 4, 0]} />
      break
    case 'tyres':
      el = [0, 1, 2].map((i) => <Part key={i} geometry={PG.tyre} color={C.rubber} position={[0.02 * i, 0.13 + i * 0.26, 0]} />)
      break
    case 'charger':
      el = (
        <>
          <Part geometry={PG.charger} color={C.white} position={[0, 0.48, 0]} />
          <Part geometry={PG.screen} color={C.mint} position={[0, 0.7, 0.13]} outline={false} />
          <Part geometry={box(0.24, 0.06, 0.03)} color={C.teal} position={[0, 0.3, 0.13]} outline={false} />
        </>
      )
      break
    case 'cafe':
      el = (
        <>
          <Part geometry={PG.pole} color={C.steel} position={[0, 0.7, 0]} scale={[1, 0.74, 1]} ow={2} />
          <Part geometry={PG.table} color={C.paper} position={[0, 0.62, 0]} />
          <Part geometry={PG.umbrella} color={C.red} position={[0, 1.55, 0]} />
          <Part geometry={PG.cup} color={C.white} position={[0.12, 0.69, 0.05]} ow={2} />
        </>
      )
      break
  }
  return (
    <group ref={ref} position={position} rotation={[0, rot, 0]} scale={0.001}>
      {el}
    </group>
  )
}

const PROP_SPOTS = [
  [-3.4, 0, -2.9],
  [3.5, 0, -3.1],
]

export default function GarageScene() {
  const bikeId = useStore((s) => s.bikeId)
  const bike = getBike(bikeId)
  const info = SCENE_INFO[bike.scene]
  return (
    <Diorama top={info.top} props={[]}>
      <Driver />
      <Ground key={bike.scene} scene={bike.scene} />
      {bike.props.map((k, i) => (
        <PropItem key={`${bikeId}-${k}`} kind={k} position={PROP_SPOTS[i]} rot={i ? -0.4 : 0.3} />
      ))}
      <Bike />
      <Poof />
      <ValueChip position={[3.3, 0.2, -0.6]} caption="HABITAT" get={() => SCENE_INFO[F.bike.scene].label} stem={8} />
    </Diorama>
  )
}
