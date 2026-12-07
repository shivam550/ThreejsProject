import { clamp, ease, smoothstep } from './util'

export const COOL = { OPEN_START: 82, OPEN_FULL: 95, FAN_ON: 102, FAN_OFF: 97, BOIL: 120, AMBIENT: 25, TIME: 2.2 }

export function createCooling() {
  return { temp: 25, thermo: 0, fan: false, pumpAngle: 0, fanAngle: 0, history: [], histT: 0, speeds: { engine: 0, radiator: 0, bypass: 0, air: 0 }, off: { engine: 0, radiator: 0, bypass: 0, air: 0 } }
}

export function tempLabel(t) {
  if (t >= COOL.BOIL) return 'OVERHEATING'
  if (t >= COOL.FAN_ON - 2) return 'HOT'
  if (t < 60) return 'WARMING UP'
  return 'NORMAL'
}

export function stepCooling(s, dt0, c) {
  const dt = dt0 * COOL.TIME
  const target = c.stuck ? 0 : smoothstep(COOL.OPEN_START, COOL.OPEN_FULL, s.temp)
  s.thermo += (target - s.thermo) * ease(dt, 1.5)
  if (s.temp > COOL.FAN_ON) s.fan = true
  if (s.temp < COOL.FAN_OFF) s.fan = false

  const airflow = c.speed / 100 + (s.fan ? 0.6 : 0)
  const heatIn = 0.5 + c.load * 2.5
  const radiator = s.thermo * (0.25 + airflow * 1.2) * (s.temp - COOL.AMBIENT) * 0.06
  const losses = (s.temp - COOL.AMBIENT) * 0.004
  s.temp = clamp(s.temp + (heatIn - radiator - losses) * dt, COOL.AMBIENT, 135)

  const pump = 0.5 + c.load * 1.5
  s.pumpAngle += pump * 6 * dt0
  if (s.fan) s.fanAngle += 18 * dt0
  s.speeds.engine = pump
  s.speeds.radiator = pump * s.thermo
  s.speeds.bypass = pump * (1 - s.thermo)
  s.speeds.air = 0.2 + airflow * 2
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt0

  s.histT += dt0
  if (s.histT > 0.2) {
    s.histT = 0
    s.history.push({ t: s.temp, o: s.thermo, f: s.fan ? 1 : 0 })
    if (s.history.length > 150) s.history.shift()
  }
}
