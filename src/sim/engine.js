import { clamp, ease, mod } from './util'

// Shared engine geometry/kinematics — used by the 3D scene AND the SVG diagram.
export const ENGINE = {
  R: 0.55, // crank throw
  L: 1.6, // con-rod length
  CRANK_Y: 1.2,
  HEAD_Y: 4.2, // chamber roof
  CROWN: 0.38, // piston pin → crown
  BORE: 0.6,
  MAX_LIFT: 0.18,
  intake: { open: -15, dur: 230 }, // crank degrees in the 720° cycle
  exhaust: { open: 505, dur: 230 },
  sparkAt: 348,
}

export const STROKES = ['INTAKE', 'COMPRESSION', 'POWER', 'EXHAUST']
export const STROKE_COLORS = ['#7CC4E8', '#F2B632', '#E5533D', '#9A968F']

export function pistonPinY(theta) {
  const { R, L, CRANK_Y } = ENGINE
  const s = Math.sin(theta)
  return CRANK_Y + R * Math.cos(theta) + Math.sqrt(L * L - R * R * s * s)
}

export function valveLift(phaseDeg, { open, dur }) {
  const rel = mod(phaseDeg - open, 720)
  return rel < dur ? Math.sin((Math.PI * rel) / dur) * ENGINE.MAX_LIFT : 0
}

/** Cam rotation (about X) that puts the lobe nose on the tappet at peak lift. */
export function camAngle(theta, { open, dur }) {
  const peak = ((open + dur / 2) * Math.PI) / 180
  return -Math.PI / 2 - (theta - peak) / 2
}

export function createEngine() {
  return {
    rpm: 0,
    angle: 0,
    phase: 0,
    stroke: 0,
    inLift: 0,
    exLift: 0,
    spark: 0,
    burn: 0,
    omega: 0,
    speeds: { fuel: 0, exhaust: 0, oil: 0, force: 0, chain: 0 },
    off: { fuel: 0, exhaust: 0, oil: 0, force: 0, chain: 0 },
  }
}

export function stepEngine(s, dt, c) {
  const running = c.ignition
  const target = running ? 1200 + c.throttle * 10800 : 0
  if (running) s.rpm += (target - s.rpm) * ease(dt, target > s.rpm ? 1.4 : 1.1)
  else s.rpm = Math.max(0, s.rpm - dt * (s.rpm * 0.7 + 180))

  const ts = c.slowmo ? 0.2 : 1
  s.omega = (s.rpm / 60) * Math.PI * 2 * (1 / 60) * ts // slowed ~60× so the eye can follow
  s.angle += s.omega * dt
  s.phase = mod((s.angle * 180) / Math.PI, 720)
  s.stroke = Math.floor(s.phase / 180)
  s.inLift = valveLift(s.phase, ENGINE.intake)
  s.exLift = valveLift(s.phase, ENGINE.exhaust)

  const firing = running && s.rpm > 300
  s.spark = firing && s.phase >= ENGINE.sparkAt && s.phase < ENGINE.sparkAt + 22 ? 1 : 0
  s.burn = firing && s.phase >= 355 && s.phase < 540 ? clamp(1 - (s.phase - 355) / 185) : 0

  const base = (0.7 + s.omega * 0.35) * ts
  s.speeds.fuel = (s.inLift / ENGINE.MAX_LIFT) * base * (0.5 + c.throttle)
  s.speeds.exhaust = (s.exLift / ENGINE.MAX_LIFT) * base * 1.2
  s.speeds.oil = s.rpm > 50 ? (0.25 + s.omega * 0.1) * Math.max(ts, 0.4) : 0
  s.speeds.force = s.burn > 0 ? 1.2 + s.omega * 0.5 : 0
  s.speeds.chain = s.omega * 0.3
  for (const k in s.speeds) s.off[k] += s.speeds[k] * dt
}
