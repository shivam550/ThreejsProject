import { clamp, ease } from './util'

export function createFuel() {
  return {
    thr: 0.2,
    rpm: 0,
    map: 30,
    pw: 2,
    duty: 0,
    afr: 14.7,
    targetAfr: 14.7,
    press: 3,
    o2: 0.45,
    phase: 0,
    spraying: false,
    running: true,
    pulses: [],
    pulseT: 0,
    speeds: { fuel: 0, air: 0, signal: 0, exhaust: 0 },
    off: { fuel: 0, air: 0, signal: 0, exhaust: 0 },
  }
}

export function afrLabel(afr) {
  if (afr < 13.2) return 'RICH'
  if (afr > 16) return 'LEAN'
  return 'STOICH'
}

export function stepFuel(s, dt, c) {
  s.thr += (c.throttle - s.thr) * ease(dt, 8)
  const cold = c.temp === 'cold'
  s.press += ((c.pump ? 3 : 0) - s.press) * ease(dt, c.pump ? 3 : 0.9)
  const pf = clamp(s.press / 3)

  s.running = pf > 0.35
  const target = s.running ? (1300 + s.thr * 9500) * (0.6 + 0.4 * pf) : 0
  s.rpm += (target - s.rpm) * ease(dt, s.running ? 1.6 : 1.2)
  if (!s.running) s.rpm = Math.max(0, s.rpm - 300 * dt)

  s.map = 30 + s.thr * 68
  s.targetAfr = cold ? 12.6 : s.thr > 0.8 ? 12.9 : 14.7
  const enrich = 14.7 / s.targetAfr
  s.pw = (1.1 + s.thr * 6.5) * enrich // ms
  const cycleMs = s.rpm > 50 ? 120000 / s.rpm : 1e9
  s.duty = clamp(s.pw / cycleMs, 0, 0.95)
  const delivered = pf
  s.afr = clamp(s.targetAfr / Math.max(delivered, 0.05), 9, 22)
  s.o2 += ((s.afr < 14.7 ? 0.82 : 0.12) - s.o2) * ease(dt, 6)

  s.phase += (s.rpm / 120) * dt * (1 / 22) // injection events, slowed ~22×
  const ph = s.phase % 1
  s.spraying = s.rpm > 50 && pf > 0.05 && ph < Math.max(0.06, s.duty)

  s.pulseT += dt
  if (s.pulseT > 1 / 30) {
    s.pulseT = 0
    s.pulses.push(s.spraying ? 1 : 0)
    if (s.pulses.length > 120) s.pulses.shift()
  }

  s.speeds.fuel = pf * (0.25 + s.duty * 2.5)
  s.speeds.air = s.rpm > 50 ? 0.4 + s.thr * 2.2 : 0
  s.speeds.signal = s.rpm > 50 ? 1.2 : 0.3
  s.speeds.exhaust = s.rpm > 50 ? 0.5 + s.thr * 1.6 : 0
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt
}
