import { clamp, ease, smoothstep } from './util'

export const STEER = { WHEELBASE: 1.4, G: 9.81, VIS: 0.22, MAX_LEAN: 0.75 }

export function createSteering() {
  return {
    push: 0,
    lean: 0,
    leanV: 0,
    steer: 0,
    yaw: 0,
    yawRate: 0,
    x: 0,
    z: 0,
    t: 0,
    blend: 1,
    trail: [],
    trailT: 0,
  }
}

/**
 * Teaching model of countersteering. Above ~20 km/h a push on the right grip steers the front
 * wheel briefly left, the bike falls into a right lean and the lean turns it right. At walking
 * pace the same push simply steers left, like a bicycle.
 */
export function stepSteering(s, dt, c) {
  s.t += dt
  const target = c.slalom ? Math.sin(s.t * 1.1) * 0.85 : c.push
  s.push += (target - s.push) * ease(dt, 10)
  const v = c.speed / 3.6
  const w = smoothstep(12, 25, c.speed)
  s.blend = w

  const leanTarget = w * s.push * STEER.MAX_LEAN * clamp((c.speed - 10) / 45, 0.25, 1) - (1 - w) * s.push * 0.08
  const wn = 3.8
  s.leanV += (wn * wn * (leanTarget - s.lean) - 2 * 0.75 * wn * s.leanV) * dt
  s.lean += s.leanV * dt

  // front wheel: steers *away* while the lean is building, then trail steers it gently into the lean
  const building = clamp(Math.abs(leanTarget - s.lean) / 0.4)
  s.steer = w ? -s.push * 0.22 * building * w + s.lean * 0.06 : 0
  s.steer += (1 - w) * -s.push * 0.4

  const turnHigh = (STEER.G * Math.tan(s.lean)) / Math.max(v, 1)
  const turnLow = (v * -s.push * 0.4) / STEER.WHEELBASE
  s.yawRate = w * turnHigh + (1 - w) * turnLow // + = turning right
  s.yaw -= s.yawRate * dt
  const sp = v * STEER.VIS
  s.x += Math.sin(s.yaw) * sp * dt
  s.z += Math.cos(s.yaw) * sp * dt

  s.trailT += dt
  if (s.trailT > 0.08) {
    s.trailT = 0
    s.trail.push([s.x, s.z])
    if (s.trail.length > 60) s.trail.shift()
  }
}
