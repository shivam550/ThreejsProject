// Synthesised sound (Web Audio, no files). Off by default; browsers only allow audio after a user gesture.

let ctx = null
let master = null
let engine = null
let noiseVoice = null
let squeal = null
let whine = null
let enabled = false
const prev = {}

function noiseBuffer(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}

function init() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  const comp = ctx.createDynamicsCompressor()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(comp).connect(ctx.destination)
  const nb = noiseBuffer(ctx)

  // engine: two detuned saws + a sub square through a low-pass
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.Q.value = 4
  const g = ctx.createGain()
  g.gain.value = 0
  const o1 = ctx.createOscillator()
  o1.type = 'sawtooth'
  const o2 = ctx.createOscillator()
  o2.type = 'sawtooth'
  const o3 = ctx.createOscillator()
  o3.type = 'square'
  const g3 = ctx.createGain()
  g3.gain.value = 0.4
  o1.connect(f)
  o2.connect(f)
  o3.connect(g3).connect(f)
  f.connect(g).connect(master)
  ;[o1, o2, o3].forEach((o) => o.start())
  engine = { o1, o2, o3, f, g }

  // generic filtered noise (wind, fan, coolant)
  const ns = ctx.createBufferSource()
  ns.buffer = nb
  ns.loop = true
  const nf = ctx.createBiquadFilter()
  nf.type = 'bandpass'
  nf.Q.value = 0.7
  const ng = ctx.createGain()
  ng.gain.value = 0
  ns.connect(nf).connect(ng).connect(master)
  ns.start()
  noiseVoice = { f: nf, g: ng }

  // tyre squeal: wobbling sine + band-passed noise
  const so = ctx.createOscillator()
  so.type = 'sine'
  so.frequency.value = 1150
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 13
  const lg = ctx.createGain()
  lg.gain.value = 60
  lfo.connect(lg).connect(so.frequency)
  const sg = ctx.createGain()
  sg.gain.value = 0
  so.connect(sg).connect(master)
  so.start()
  lfo.start()
  squeal = { g: sg }

  // electric motor whine
  const wo = ctx.createOscillator()
  wo.type = 'triangle'
  wo.frequency.value = 300
  const wg = ctx.createGain()
  wg.gain.value = 0
  wo.connect(wg).connect(master)
  wo.start()
  whine = { o: wo, g: wg }
  noiseBuffer.cached = nb
}

const set = (param, v, t = 0.05) => ctx && param.setTargetAtTime(v, ctx.currentTime, t)

export function setSound(on) {
  enabled = on
  if (on) {
    init()
    if (!ctx) return
    ctx.resume()
    set(master.gain, 0.55, 0.1)
  } else if (ctx) {
    set(master.gain, 0, 0.05)
  }
}

/** One-shot blip. kind: click | clunk | tick | thud */
function blip(kind) {
  if (!enabled || !ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  const spec = {
    click: ['square', 2400, 600, 0.04, 0.12],
    clunk: ['triangle', 140, 50, 0.22, 0.5],
    tick: ['square', 220, 160, 0.03, 0.12],
    thud: ['sine', 90, 40, 0.2, 0.45],
  }[kind]
  o.type = spec[0]
  o.frequency.setValueAtTime(spec[1], t)
  o.frequency.exponentialRampToValueAtTime(spec[2], t + spec[3])
  g.gain.setValueAtTime(spec[4], t)
  g.gain.exponentialRampToValueAtTime(0.001, t + spec[3] + 0.02)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + spec[3] + 0.05)
}

function setEngine(rpm, load = 0.3) {
  const fire = Math.max(rpm, 1) / 60 / 2 // single-cylinder firing frequency
  set(engine.o1.frequency, fire * 2)
  set(engine.o2.frequency, fire * 2.02)
  set(engine.o3.frequency, fire)
  set(engine.f.frequency, 180 + rpm / 9 + load * 600)
  set(engine.g.gain, rpm > 120 ? 0.1 + load * 0.12 : 0, 0.08)
}
function setNoise(gain, freq = 800) {
  set(noiseVoice.g.gain, gain, 0.1)
  set(noiseVoice.f.frequency, freq, 0.1)
}

/** Called once per frame with the active lesson's simulation. */
export function audioTick(lessonId, s, c) {
  if (!enabled || !ctx) return
  const last = prev[lessonId] || (prev[lessonId] = {})
  let rpm = 0
  let load = 0.3
  let noise = 0
  let noiseF = 800
  let squealOn = 0

  switch (lessonId) {
    case 'engine':
    case 'fuel':
      rpm = s.rpm
      load = c.throttle ?? 0.3
      break
    case 'ignition':
      rpm = s.running ? s.rpm : 0
      break
    case 'clutch':
      rpm = s.engineRpm
      if ((last.L ?? 0) < 0.05 && s.L >= 0.05) blip('click')
      if ((last.L ?? 0) > 0.05 && s.L <= 0.05) blip('click')
      last.L = s.L
      break
    case 'gearbox':
      rpm = s.rpm
      if (last.gear !== undefined && last.gear !== s.gear) blip('clunk')
      last.gear = s.gear
      break
    case 'chain':
      rpm = s.engineRpm
      load = 0.2
      break
    case 'cooling':
      rpm = 1500 + c.load * 6000
      noise = s.fan ? 0.18 : 0
      noiseF = 500
      break
    case 'brakes':
      squealOn = s.skid ? 0.09 : s.absActive > 0 ? 0.03 : 0
      if (last.pulses !== undefined && s.absPulses > last.pulses) blip('tick')
      last.pulses = s.absPulses
      noise = (s.v / 16.7) * 0.06
      noiseF = 400
      break
    case 'suspension':
      if (s.impact > 0.5 && !(last.impact > 0.5)) blip('thud')
      last.impact = s.impact
      noise = (c.speed / 100) * 0.05
      noiseF = 300
      break
    case 'steering':
      noise = (c.speed / 120) * 0.12
      noiseF = 600 + c.speed * 6
      rpm = 2500 + c.speed * 50
      load = 0.15
      break
  }
  setEngine(rpm, load)
  setNoise(noise, noiseF)
  set(squeal.g.gain, squealOn, 0.05)
}

/** Silence continuous voices (e.g. when switching lessons). */
export function audioHush() {
  if (!ctx) return
  set(engine.g.gain, 0)
  set(noiseVoice.g.gain, 0)
  set(squeal.g.gain, 0)
  set(whine.g.gain, 0)
}

// Garage: each engine layout gets its own note. A V-twin thumps, a four screams, electric whines.
const VOICE = {
  four: { idle: 2200, top: 10500, cyl: 4 },
  twin: { idle: 1500, top: 6500, cyl: 2 },
  vtwin: { idle: 950, top: 3400, cyl: 2 },
  single: { idle: 1400, top: 6500, cyl: 1 },
  scoot: { idle: 1800, top: 7000, cyl: 1 },
}
export function audioGarage(bike, speed, changed) {
  if (!enabled || !ctx) return
  if (changed) blip('clunk')
  const s = bike.shape
  const kind = s.eFour ? 'four' : s.eVtwin ? 'vtwin' : s.eTwin ? 'twin' : s.eSingle ? 'single' : s.eScoot ? 'scoot' : 'elec'
  const k = Math.min(1, speed / 6)
  if (kind === 'elec') {
    setEngine(0)
    set(whine.o.frequency, 180 + k * 900, 0.1)
    set(whine.g.gain, 0.02 + k * 0.05, 0.1)
  } else {
    const v = VOICE[kind]
    const rpm = v.idle + (v.top - v.idle) * k
    setEngine(rpm * v.cyl, 0.15 + k * 0.4)
    set(whine.g.gain, 0)
  }
  setNoise(k * 0.07, 500 + k * 600)
  set(squeal.g.gain, 0)
}
