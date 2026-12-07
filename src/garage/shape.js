import { BIKES, BASE, getBike } from './bikes'

// Side-view geometry shared by the 3D bike and every SVG drawing of it.
// Points are [z, y]: z forward, y up, ground at y = 0.

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k]
const lerp = (a, b, t) => a + (b - a) * t
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Two-bone IK in the side plane. `pick(b1, b2)` chooses which of the two joint solutions to use. */
export function ik(a, c, l1, l2, pick) {
  const dz = c[0] - a[0]
  const dy = c[1] - a[1]
  const raw = Math.hypot(dz, dy) || 1e-6
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3)
  const u = [dz / raw, dy / raw]
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const base = add(a, u, along)
  const b1 = [base[0] - u[1] * h, base[1] + u[0] * h]
  const b2 = [base[0] + u[1] * h, base[1] - u[0] * h]
  return pick(b1, b2)
}

export const ENGINE_KEYS = ['eFour', 'eTwin', 'eVtwin', 'eSingle', 'eScoot', 'eElec']

/** Every anchor the bike and rider need, from a (possibly mid-morph) parameter set. */
export function computeBike(p) {
  const rake = (p.rake * Math.PI) / 180
  const rear = [-p.wb / 2, p.rr]
  const front = [p.wb / 2, p.rf]
  const up = [-Math.sin(rake), Math.cos(rake)] // up the steering axis
  const forkLen = Math.max(0.3, (p.headY - p.rf) / Math.cos(rake))
  const headTop = add(front, up, forkLen)
  const headBot = add(headTop, up, -0.34)
  const grip = [headTop[0] - p.barBack, headTop[1] + p.barUp]

  const pivotY = lerp(p.rr, p.seatY, 0.36)
  const pivot = [-0.2, pivotY]
  const engine = [0.12, pivotY - 0.12] // engine centre
  const seatFront = p.seatZ + p.seatLen / 2
  const seatRear = p.seatZ - p.seatLen / 2
  const seat = [p.seatZ, p.seatY]

  const tankFront = headTop[0] - 0.1
  const tank = [tankFront - p.tankLen / 2, p.headY - p.tankH * 0.42]
  const tankTilt = Math.atan2(p.headY - p.seatY, Math.max(0.2, tankFront - seatFront)) * 0.45

  const tailAng = Math.atan(p.tail)
  const tailStart = [seatRear + 0.15, p.seatY - 0.12]
  const tail = add(tailStart, [-Math.cos(tailAng), Math.sin(tailAng)], p.tailLen / 2)
  const tailEnd = add(tailStart, [-Math.cos(tailAng), Math.sin(tailAng)], p.tailLen)

  const peg = [p.pegZ, p.pegY]

  // exhaust: out of the front of the cylinder head, under the engine, back to the silencer
  const ex0 = [engine[0] + 0.32, engine[1] + 0.12]
  const ex1 = [engine[0] - 0.05, Math.max(0.28, engine[1] - 0.42)]
  const ex2 = [p.exZ + p.exLen, p.exY]
  const ex3 = [p.exZ, p.exY + 0.02]

  // ── rider
  const seatedHip = [seatFront - 0.3, p.seatY + 0.06]
  const standHip = [p.pegZ + 0.14, p.pegY + 1.02]
  const hip = lerp2(seatedHip, standHip, p.stand)
  const lean = p.lean
  const TORSO = 0.72
  const shoulder = add(hip, [Math.sin(lean), Math.cos(lean)], TORSO)
  const neckLean = lean * 0.55
  const helmet = add(shoulder, [Math.sin(neckLean) + 0.08, Math.cos(neckLean)], 0.3)
  const knee = ik(hip, peg, 0.56, 0.56, (a, b) => (a[0] > b[0] ? a : b))
  const elbow = ik(shoulder, grip, 0.42, 0.44, (a, b) => (a[1] < b[1] ? a : b))

  // ── geometry numbers for the diagrams
  const trail = (p.rf * Math.sin(rake) - 0.06) / Math.cos(rake)

  return {
    rake, rear, front, up, forkLen, headTop, headBot, grip, pivot, engine, seat, seatFront, seatRear,
    tank, tankTilt, tail, tailAng, tailStart, tailEnd, peg, ex0, ex1, ex2, ex3,
    hip, shoulder, helmet, knee, elbow, trail,
  }
}

// ── live morph state, shared by the 3D scene and the SVG diagram ────────────
export const garage = {
  cur: { ...getBike('commuter').shape },
  vel: {},
  id: null,
  changedAt: -10,
  speed: 0,
  dist: 0,
}
for (const k of Object.keys(BASE)) garage.vel[k] = 0

export function snapTo(id) {
  garage.cur = { ...getBike(id).shape }
  for (const k of Object.keys(BASE)) garage.vel[k] = 0
  garage.id = id
}

/** Springy morph toward the target shape. A little overshoot gives the toy "boing". */
export function stepMorph(target, dt, instant) {
  if (instant) {
    Object.assign(garage.cur, target)
    return
  }
  const K = 70
  const D = 9.5
  for (const k in target) {
    const x = garage.cur[k]
    const v = garage.vel[k] + ((target[k] - x) * K - garage.vel[k] * D) * dt
    garage.vel[k] = v
    garage.cur[k] = x + v * dt
  }
}

export const settled = () => Object.values(garage.vel).every((v) => Math.abs(v) < 0.01)

/** Ride speed (scene units/s) by type: how fast the ground scrolls. */
export const RIDE_SPEED = { commuter: 3, sport: 6, naked: 4.5, cruiser: 3.8, touring: 4.4, adventure: 3.6, dirt: 3.8, scooter: 2.6, cafe: 4.2, electric: 4 }

export { BIKES }
export const len2 = len
