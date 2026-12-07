import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { makeOutlineMaterial, makeToonMaterial } from './toon'

const UP = new THREE.Vector3(0, 1, 0)
const arrowGeo = new THREE.ConeGeometry(0.11, 0.3, 14)
const val = (v) => (typeof v === 'function' ? v() : v)

/**
 * Animated dashed flow line with travelling arrowheads. Drawn on top of geometry (x-ray)
 * so flows inside pipes stay readable. `speed` may be a number or a function (units/sec;
 * negative reverses the flow). `active` hides the flow when it returns false.
 */
export function Flow({
  points,
  color,
  speed = 1,
  active,
  width = 4,
  arrows = 3,
  closed = false,
  dash = 0.3,
  gap = 0.2,
  arrowScale = 1,
}) {
  const key = JSON.stringify(points)
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.35),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, closed],
  )
  const linePts = useMemo(() => curve.getSpacedPoints(closed ? 160 : 90), [curve, closed])
  const len = useMemo(() => curve.getLength(), [curve])

  const group = useRef()
  const line = useRef()
  const under = useRef()
  const arrowRefs = useRef([])
  const off = useRef(Math.random() * 10)
  const dir = useRef(1)
  const fade = useRef(1)

  const mats = useMemo(
    () => ({
      body: makeToonMaterial(color, { depthTest: false }),
      edge: makeOutlineMaterial(2.2, undefined, { depthTest: false }),
    }),
    [color],
  )

  useLayoutEffect(() => {
    for (const [ref, order] of [
      [under, 15],
      [line, 16],
    ]) {
      const m = ref.current?.material
      if (!m) continue
      m.depthTest = false
      m.transparent = true
      ref.current.renderOrder = order
    }
  }, [linePts])

  const tan = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const on = active ? active() : true
    if (group.current) group.current.visible = on
    if (!on) return
    const s = val(speed)
    off.current += s * dt
    if (Math.abs(s) > 1e-3) dir.current = Math.sign(s)
    const moving = Math.abs(s) > 0.02
    fade.current += ((moving ? 1 : 0.35) - fade.current) * Math.min(1, dt * 6)
    if (line.current) {
      line.current.material.dashOffset = -off.current
      line.current.material.opacity = 0.95 * fade.current
    }
    if (under.current) under.current.material.opacity = 0.22 * fade.current
    const n = arrowRefs.current.length
    for (let i = 0; i < n; i++) {
      const a = arrowRefs.current[i]
      if (!a) continue
      let u = (off.current / len + i / n) % 1
      if (u < 0) u += 1
      curve.getPointAt(u, a.position)
      curve.getTangentAt(u, tan).multiplyScalar(dir.current)
      a.quaternion.setFromUnitVectors(UP, tan)
      a.scale.setScalar(arrowScale * (moving ? 1 : 0.001))
    }
  })

  return (
    <group ref={group}>
      <Line ref={under} points={linePts} color={color} lineWidth={width + 3} transparent opacity={0.22} />
      <Line
        ref={line}
        points={linePts}
        color={color}
        lineWidth={width}
        dashed
        dashSize={dash}
        gapSize={gap}
        transparent
      />
      {Array.from({ length: arrows }, (_, i) => (
        <group key={i} ref={(el) => (arrowRefs.current[i] = el)}>
          <mesh geometry={arrowGeo} material={mats.edge} renderOrder={17} />
          <mesh geometry={arrowGeo} material={mats.body} renderOrder={18} />
        </group>
      ))}
    </group>
  )
}
