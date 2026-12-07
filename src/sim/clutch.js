import { clamp, ease, smoothstep } from './util'

export const CLUTCH = { PRIMARY: 1.6, VIS: 1 / 45 }

export function createClutch() {
  return {
    L: 0, // smoothed lever (0 = released, 1 = pulled in)
    e: 1, // engagement 0..1
    explode: 0,
    engineRpm: 1500,
    inRpm: 0,
    outRpm: 0,
    slip: 0,
    heat: 0,
    crankAngle: 0,
    basketAngle: 0,
    hubAngle: 0,
    speeds: { primary: 0, plates: 0, output: 0, cable: 0 },
    off: { primary: 0, plates: 0, output: 0, cable: 0 },
  }
}

export function clutchState(s) {
  if (s.e > 0.97) return 'ENGAGED'
  if (s.e < 0.03) return 'DISENGAGED'
  return 'FRICTION ZONE'
}

export function stepClutch(s, dt, c) {
  const prevL = s.L
  s.L += (c.lever - s.L) * ease(dt, 14)
  s.explode += ((c.explode ? 1 : 0) - s.explode) * ease(dt, 5)
  s.engineRpm += (c.rpm - s.engineRpm) * ease(dt, 2.5)
  s.inRpm = s.engineRpm / CLUTCH.PRIMARY
  s.e = 1 - smoothstep(0.3, 0.78, s.L)

  if (s.e > 0.985) s.outRpm += (s.inRpm - s.outRpm) * ease(dt, 10)
  else s.outRpm += (s.inRpm * s.e - s.outRpm) * ease(dt, 0.6 + 2.5 * s.e)

  s.slip = s.inRpm > 1 ? clamp((s.inRpm - s.outRpm) / s.inRpm) : 0
  s.heat += (clamp(s.slip * s.e * 4) - s.heat) * ease(dt, 1.5)

  const w = (rpm) => (rpm / 60) * Math.PI * 2 * CLUTCH.VIS
  s.crankAngle += w(s.engineRpm) * dt // meshes with the basket gear, so they turn opposite ways
  s.basketAngle -= w(s.inRpm) * dt
  s.hubAngle -= w(s.outRpm) * dt

  s.speeds.primary = 0.5 + (s.engineRpm / 9000) * 2.2
  s.speeds.plates = s.e * s.speeds.primary
  s.speeds.output = (s.outRpm / (9000 / CLUTCH.PRIMARY)) * 2.4
  s.speeds.cable = (s.L - prevL) / Math.max(dt, 1e-3) * 1.5 + (s.L > 0.02 ? 0.25 : 0)
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt
}

export const STACK = ['F', 'S', 'F', 'S', 'F', 'S', 'F']
export const THICK = { F: 0.1, S: 0.06 }
const X0 = -0.82

/** Plate centres (axis X) + pressure-plate/bolt positions, shared by the 3D scene and the diagram. */
export function plateLayout(s) {
  const gap = 0.004 + s.L * 0.03 + s.explode * 0.3
  let x = X0
  const plates = STACK.map((t) => {
    const th = THICK[t]
    const c = x + th / 2
    x += th + gap
    return { type: t, x: c, th }
  })
  const pressureX = x + 0.07 + s.L * 0.1 + s.explode * 0.3
  const boltX = Math.max(1.22, pressureX + 0.4) + s.explode * 0.3
  return { plates, pressureX, boltX }
}
