import { clamp, ease, mod } from './util'

export const IGN = { DWELL: 70, VIS: 1 / 70 }

export function createIgnition() {
  return {
    rpm: 0,
    running: true,
    angle: 0,
    phase: 0,
    advance: 10,
    coil: 0,
    spark: 0,
    batteryV: 12.6,
    gen: 0,
    load: 0,
    net: 0,
    scope: [],
    scopeT: 0,
    speeds: { charge: 0, load: 0, trigger: 0, hv: 0, lowv: 0 },
    off: { charge: 0, load: 0, trigger: 0, hv: 0, lowv: 0 },
  }
}

export function stepIgnition(s, dt, c) {
  s.running = !c.kill
  if (s.running) s.rpm += (c.rpm - s.rpm) * ease(dt, s.rpm < 300 ? 3 : 2)
  else s.rpm = Math.max(0, s.rpm - dt * (s.rpm * 0.7 + 200))

  s.advance = 10 + clamp((s.rpm - 1000) / 9000) * 25
  s.angle += (s.rpm / 60) * Math.PI * 2 * IGN.VIS * dt
  const prevPhase = s.phase
  s.phase = mod((s.angle * 180) / Math.PI, 720)
  const sparkAt = 360 - s.advance
  const start = sparkAt - IGN.DWELL
  const firing = s.running && s.rpm > 300
  if (firing && s.phase >= start && s.phase < sparkAt) s.coil = (s.phase - start) / IGN.DWELL
  else s.coil = Math.max(0, s.coil - dt * 30)
  const crossed = prevPhase < sparkAt && s.phase >= sparkAt
  if (firing && crossed) s.spark = 1
  s.spark = Math.max(0, s.spark - dt * 6)

  // charging system
  s.gen = clamp((s.rpm - 900) / 4000) * 18 // amps the stator can supply after regulation
  s.load = 5 + (c.headlight ? 5 : 0) + (s.running ? 1.5 : 0)
  s.net = s.gen - s.load
  const targetV = s.net > 0 ? 14.2 : 12.6 - clamp(-s.net / 10) * 0.9
  s.batteryV += (targetV - s.batteryV) * ease(dt, s.net > 0 ? 0.8 : 0.25)

  s.scopeT += dt
  if (s.scopeT > 1 / 45) {
    s.scopeT = 0
    s.scope.push({ c: s.coil, s: s.spark > 0.6 ? 1 : 0 })
    if (s.scope.length > 120) s.scope.shift()
  }

  s.speeds.charge = Math.max(0, s.net) / 5 + (s.gen > 0 ? 0.2 : 0)
  s.speeds.load = s.load / 6
  s.speeds.trigger = s.rpm > 50 ? 0.4 + s.rpm / 6000 : 0
  s.speeds.hv = s.spark * 6
  s.speeds.lowv = s.coil > 0 ? 1 : 0.1
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt
}
