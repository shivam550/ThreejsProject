import { clamp, ease } from './util'

export const BRAKES = { V0: 60 / 3.6, G: 9.81, VIS: 0.045, WHEEL_R: 0.3, B_MAX: 15 }

export function createBrakes() {
  return {
    v: BRAKES.V0, // bike speed m/s
    w: BRAKES.V0, // wheel surface speed m/s
    p: 0, // line pressure 0..1
    dp: 0, // smoothed pressure rate
    absMode: 0,
    absActive: 0,
    absPulses: 0,
    slip: 0,
    decel: 0,
    skid: false,
    stopped: false,
    wheelAngle: 0,
    road: 0,
    history: [],
    histT: 0,
    speeds: { fluid: 0, signal: 0, clamp: 0 },
    off: { fluid: 0, signal: 0, clamp: 0 },
  }
}

function tyreMu(slip, mu) {
  // Classic tyre curve: grip rises to a peak at ~15% slip, then falls off toward a locked slide.
  return slip < 0.15 ? (mu * slip) / 0.15 : mu * (1 - (0.3 * (slip - 0.15)) / 0.85)
}

export function restartBrakes(s) {
  Object.assign(s, { v: BRAKES.V0, w: BRAKES.V0, p: 0, slip: 0, absMode: 0, stopped: false, history: [] })
}

export function stepBrakes(s, dt, c) {
  const mu = c.surface === 'wet' ? 0.5 : 1.0
  const N = 16
  const h = dt / N
  const p0 = s.p
  const demand = c.lever
  let decelSum = 0

  for (let i = 0; i < N; i++) {
    if (demand <= 0.02) {
      // Lever released: rider rolls back on the throttle and cruises at 60 km/h.
      s.p += (0 - s.p) * ease(h, 10)
      s.v = Math.min(BRAKES.V0, s.v + 3 * h)
      s.w = s.v
      s.slip = 0
      s.absMode = 0
      s.stopped = false
      continue
    }
    if (s.v <= 0.25) {
      s.v = 0
      s.w = 0
      s.slip = 0
      s.stopped = true
      s.absMode = 0
      s.p += (demand - s.p) * ease(h, 12)
      continue
    }
    if (c.abs) {
      if (s.slip > 0.2 && s.v > 1.5) {
        if (s.absMode === 0) s.absPulses++
        s.absMode = 1
      } else if (s.slip < 0.08) s.absMode = 0
      if (s.absMode === 1) {
        s.p = Math.max(0, s.p - 14 * h)
        s.absActive = 0.4
      } else s.p += (demand - s.p) * ease(h, 7)
    } else {
      s.absMode = 0
      s.p += (demand - s.p) * ease(h, 12)
    }
    const B = s.p * BRAKES.B_MAX
    s.slip = clamp((s.v - s.w) / s.v)
    const F = tyreMu(s.slip, mu) * BRAKES.G
    s.w = clamp(s.w + ((F - B) / 0.18) * h, 0, s.v)
    s.v = Math.max(0, s.v - F * h)
    decelSum += F
  }

  s.decel = decelSum / N
  s.absActive = Math.max(0, s.absActive - dt)
  s.skid = s.slip > 0.8 && s.v > 0.5
  s.dp += ((s.p - p0) / Math.max(dt, 1e-3) - s.dp) * ease(dt, 20)

  const rad = (s.w / BRAKES.WHEEL_R) * BRAKES.VIS
  s.wheelAngle += rad * dt
  s.road += s.v * (BRAKES.VIS / BRAKES.WHEEL_R) * 2.27 * dt

  s.speeds.fluid = clamp(s.dp * 2.2, -3, 3) + (s.p > 0.03 ? 0.15 : 0)
  s.speeds.signal = 0.3 + (s.w / BRAKES.V0) * 2.2
  s.speeds.clamp = s.p > 0.03 ? 0.4 + s.p * 1.6 : 0
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt

  s.histT += dt
  if (s.histT > 1 / 20) {
    s.histT = 0
    s.history.push({ v: s.v, w: s.w, p: s.p, abs: s.absMode })
    if (s.history.length > 120) s.history.shift()
  }
}
