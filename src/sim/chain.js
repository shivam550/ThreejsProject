import { ease } from './util'

export const CHAIN = { PITCH: 0.015875, R_PER_TOOTH: 0.026, WHEEL_C: 1.95, TOP_GEAR: 1.7 * 1.15, VIS: 0.12 }

export function slackStatus(mm) {
  if (mm < 20) return 'TOO TIGHT'
  if (mm > 45) return 'TOO LOOSE'
  return 'GOOD'
}

export function createChain() {
  return {
    engineRpm: 5000,
    frontRpm: 0,
    wheelRpm: 0,
    speed: 0,
    ratio: 3,
    chainV: 0,
    frontAngle: 0,
    rearAngle: 0,
    chainOff: 0,
    slack: 30,
    speeds: { torque: 0 },
    off: { torque: 0 },
  }
}

export function stepChain(s, dt, c) {
  s.engineRpm += (c.rpm - s.engineRpm) * ease(dt, 3)
  s.slack += (c.slack - s.slack) * ease(dt, 10)
  s.ratio = c.rear / c.front
  s.frontRpm = s.engineRpm / CHAIN.TOP_GEAR
  s.wheelRpm = s.frontRpm / s.ratio
  s.speed = s.wheelRpm * CHAIN.WHEEL_C * 0.06
  s.chainV = (s.frontRpm * c.front * CHAIN.PITCH) / 60 // m/s

  const v = s.chainV * CHAIN.VIS
  s.chainOff += v * dt
  s.frontAngle -= (v / (c.front * CHAIN.R_PER_TOOTH)) * dt
  s.rearAngle -= (v / (c.rear * CHAIN.R_PER_TOOTH)) * dt
  s.speeds.torque = 0.4 + (s.engineRpm / 10000) * 1.6
  s.off.torque += s.speeds.torque * dt
}
