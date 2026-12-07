import { clamp } from './util'

export const SUSP = { UNIT_MM: 250, MS: 1, MU: 0.12, KT: 1500, G: 39 } // G in diorama units/s² (1 unit = 250 mm)
const Z0 = -((SUSP.MS + SUSP.MU) * SUSP.G) / SUSP.KT // static tyre squash

/** Road height at distance x for a road type. */
export function roadHeight(x, type) {
  if (type === 'smooth') return 0.006 * Math.sin(x * 3.1) + 0.004 * Math.sin(x * 7.3)
  const period = type === 'bumps' ? 4 : 6
  const local = ((x % period) + period) % period - period / 2
  if (type === 'bumps') {
    const w = 0.7
    return Math.abs(local) < w / 2 ? 0.14 * 0.5 * (1 + Math.cos((Math.PI * local) / (w / 2))) : 0
  }
  const w = 0.9
  return Math.abs(local) < w / 2 ? -0.15 * (0.5 + 0.5 * Math.cos((Math.PI * local) / (w / 2))) : 0
}

export function createSuspension() {
  return {
    dist: 0,
    zs: Z0,
    vs: 0,
    zu: Z0,
    vu: 0,
    road: 0,
    impact: 0,
    accRms: 0,
    peakTravel: 0,
    history: [],
    histT: 0,
    speeds: { oil: 0 },
    off: { oil: 0 },
  }
}

export function stepSuspension(s, dt, c) {
  const k = 60 + c.stiffness * 200
  const cd = 1.5 + c.damping * 26
  const v = (c.speed / 3.6) * 0.18 // diorama units per second
  const N = 24
  const h = (dt * 0.8) / N
  let accSum = 0
  for (let i = 0; i < N; i++) {
    s.dist += v * h * (1 / 0.8)
    s.road = roadHeight(s.dist, c.road)
    // spring is preloaded to carry the body's weight at zero deflection; gravity acts on both masses
    const fs = k * (s.zs - s.zu) + cd * (s.vs - s.vu) - SUSP.MS * SUSP.G
    const ft = Math.max(0, SUSP.KT * (s.road - s.zu))
    const as = -fs / SUSP.MS - SUSP.G
    const au = (fs + ft) / SUSP.MU - SUSP.G
    s.vs += as * h
    s.vu += au * h
    s.zs += s.vs * h
    s.zu += s.vu * h
    accSum += as * as
  }
  if (!Number.isFinite(s.zs) || Math.abs(s.zs) > 2 || Math.abs(s.zu) > 2) Object.assign(s, { zs: Z0, zu: Z0, vs: 0, vu: 0 })
  const rms = Math.sqrt(accSum / N)
  s.accRms += (rms - s.accRms) * Math.min(1, dt * 1.5)
  s.impact = clamp(Math.abs(s.vu - s.vs) / 1.6)
  const travel = (s.zu - s.zs) * SUSP.UNIT_MM
  s.peakTravel = Math.max(Math.abs(travel), s.peakTravel * (1 - dt * 0.8))
  s.speeds.oil = clamp((s.vu - s.vs) * 3, -4, 4)
  s.off.oil += s.speeds.oil * dt

  s.histT += dt
  if (s.histT > 1 / 30) {
    s.histT = 0
    s.history.push({ r: s.road, u: s.zu, b: s.zs })
    if (s.history.length > 150) s.history.shift()
  }
}

export function comfortLabel(s, c) {
  if (c.damping < 0.15 && Math.abs(s.zs) > 0.02) return 'BOUNCY'
  if (s.accRms > 9) return 'HARSH'
  if (s.accRms > 4) return 'FIRM'
  return 'PLUSH'
}
