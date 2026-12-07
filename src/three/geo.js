import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// All geometry is generated in code — no model files.

const extrude = (shape, depth, curveSegments = 32) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments })

/** Solid annulus sector, height along +Y from 0..h. Angles in radians; world x = r cos a, z = -r sin a. */
export function annulusSectorY(ri, ro, a0, a1, h, seg = 32) {
  const s = new THREE.Shape()
  if (ri <= 0) {
    s.moveTo(0, 0)
    s.absarc(0, 0, ro, a0, a1, false)
    s.lineTo(0, 0)
  } else {
    s.absarc(0, 0, ro, a0, a1, false)
    s.absarc(0, 0, ri, a1, a0, true)
  }
  const g = extrude(s, h, seg)
  g.rotateX(-Math.PI / 2)
  return g
}

const centerAlongX = (g, depth) => {
  g.translate(0, 0, -depth / 2)
  g.rotateY(Math.PI / 2)
  return g
}

/** Flat ring (annulus) whose axis is X, centred on origin. */
export function ringX(ri, ro, depth, holes = []) {
  const s = new THREE.Shape()
  s.absarc(0, 0, ro, 0, Math.PI * 2, false)
  if (ri > 0) {
    const h = new THREE.Path()
    h.absarc(0, 0, ri, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  for (const [x, y, r] of holes) {
    const h = new THREE.Path()
    h.absarc(x, y, r, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  return centerAlongX(extrude(s, depth, 48), depth)
}

/** Spur gear / sprocket with axis X. */
export function gearX(r, teeth, depth, hole = 0, toothDepth = 0.12) {
  const s = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  const rr = r - toothDepth
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    const pts = [
      [rr, a],
      [r, a + step * 0.22],
      [r, a + step * 0.48],
      [rr, a + step * 0.7],
    ]
    pts.forEach(([rad, ang], j) => {
      const x = rad * Math.cos(ang)
      const y = rad * Math.sin(ang)
      if (i === 0 && j === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    })
  }
  s.closePath()
  if (hole > 0) {
    const h = new THREE.Path()
    h.absarc(0, 0, hole, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  return centerAlongX(extrude(s, depth, 8), depth)
}

/** Cylinder whose axis is X. */
export function cylX(r, len, seg = 28, r2 = r) {
  return new THREE.CylinderGeometry(r2, r, len, seg).rotateZ(-Math.PI / 2)
}
/** Cylinder whose axis is Z. */
export function cylZ(r, len, seg = 28) {
  return new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2)
}
export function cylY(r, len, seg = 28, r2 = r) {
  return new THREE.CylinderGeometry(r, r2, len, seg)
}

export function rbox(w, h, d, radius = 0.06) {
  return new RoundedBoxGeometry(w, h, d, 3, radius)
}

export function box(w, h, d) {
  return new THREE.BoxGeometry(w, h, d)
}

/** Tube along a list of points. */
export function tube(points, r, closed = false, seg = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.3)
  return new THREE.TubeGeometry(curve, seg, r, 10, closed)
}

/** Coil spring along +Y from 0..len (unit length scaled later). */
export function springY(r, coils, len, wire) {
  const pts = []
  const n = coils * 24
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = t * coils * Math.PI * 2
    pts.push(new THREE.Vector3(r * Math.cos(a), t * len, r * Math.sin(a)))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return new THREE.TubeGeometry(curve, n * 2, wire, 6, false)
}

/** Cam lobe with axis X: base circle + nose that mirrors the valve-lift curve. Nose points to local -Z. */
export function camLobeX(base, lift, durDeg, depth) {
  const pts = []
  const half = ((durDeg / 4) * Math.PI) / 180 // cam half-width (cam turns at half crank speed)
  const N = 96
  for (let i = 0; i < N; i++) {
    const phi = (i / N) * Math.PI * 2 - Math.PI
    let r = base
    if (Math.abs(phi) < half) r = base + lift * Math.cos((Math.PI / 2) * (phi / half))
    pts.push(new THREE.Vector2(r * Math.cos(phi), r * Math.sin(phi)))
  }
  const s = new THREE.Shape(pts)
  return centerAlongX(extrude(s, depth, 8), depth)
}

/** Crank web/counterweight in the YZ plane with the crank pin at local +Y. Axis X. */
export function crankWebX(pinR, bossR, weightR, depth) {
  const pts = []
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI - (i / 16) * Math.PI
    pts.push(new THREE.Vector2(bossR * Math.cos(a), pinR + bossR * Math.sin(a)))
  }
  const a0 = -0.25
  const a1 = -Math.PI + 0.25
  for (let i = 0; i <= 32; i++) {
    const a = a0 + (i / 32) * (a1 - a0)
    pts.push(new THREE.Vector2(weightR * Math.cos(a), weightR * Math.sin(a)))
  }
  const s = new THREE.Shape(pts)
  return centerAlongX(extrude(s, depth, 8), depth)
}

/** Traffic-cone style cone. */
export function cone(r, h, seg = 20) {
  return new THREE.ConeGeometry(r, h, seg)
}
