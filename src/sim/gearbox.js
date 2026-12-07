import { ease } from './util'

export const GEARBOX = {
  RATIOS: [0, 2.8, 2.0, 1.6, 1.33, 1.15], // N, 1st … 5th
  PRIMARY: 1.7,
  FINAL: 2.8,
  WHEEL_C: 1.95, // rear tyre circumference, m
  VIS: 1 / 55,
  REDLINE: 10000,
}

export const roadSpeed = (rpm, gear) =>
  gear ? (rpm / (GEARBOX.PRIMARY * GEARBOX.RATIOS[gear] * GEARBOX.FINAL)) * GEARBOX.WHEEL_C * 0.06 : 0

export function createGearbox() {
  return {
    gear: 0,
    rpm: 3000,
    inRpm: 0,
    outRpm: 0,
    speed: 0,
    inAngle: 0,
    outAngle: 0,
    gearAngles: [0, 0, 0, 0, 0, 0],
    drum: 0,
    dogs: [0, 0, 0, 0, 0, 0],
    speeds: { torque: 0 },
    off: { torque: 0 },
  }
}

export function stepGearbox(s, dt, c) {
  s.rpm += (c.rpm - s.rpm) * ease(dt, 3)
  s.gear = Number(c.gear)
  s.drum += ((s.gear * Math.PI * 2) / 6 - s.drum) * ease(dt, 10)
  for (let g = 1; g <= 5; g++) s.dogs[g] += ((g === s.gear ? 1 : 0) - s.dogs[g]) * ease(dt, 14)

  s.inRpm = s.rpm / GEARBOX.PRIMARY
  const target = s.gear ? s.inRpm / GEARBOX.RATIOS[s.gear] : 0
  s.outRpm += (target - s.outRpm) * ease(dt, s.gear ? 4 : 1.2)
  s.speed = (s.outRpm / GEARBOX.FINAL) * GEARBOX.WHEEL_C * 0.06

  const w = (rpm) => (rpm / 60) * Math.PI * 2 * GEARBOX.VIS
  s.inAngle += w(s.inRpm) * dt
  for (let g = 1; g <= 5; g++) s.gearAngles[g] -= w(s.inRpm / GEARBOX.RATIOS[g]) * dt
  s.outAngle -= w(s.outRpm) * dt

  s.speeds.torque = s.gear ? 0.5 + (s.rpm / GEARBOX.REDLINE) * 2 : 0
  s.off.torque += s.speeds.torque * dt
}
