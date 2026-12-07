import { useEffect, useReducer } from 'react'
import { createEngine, stepEngine } from './engine'
import { createClutch, stepClutch } from './clutch'
import { createBrakes, stepBrakes, restartBrakes } from './brakes'
import { createGearbox, stepGearbox } from './gearbox'
import { createChain, stepChain } from './chain'
import { createSuspension, stepSuspension } from './suspension'
import { createSteering, stepSteering } from './steering'
import { createFuel, stepFuel } from './fuel'
import { createIgnition, stepIgnition } from './ignition'
import { createCooling, stepCooling } from './cooling'

const REGISTRY = {
  engine: [createEngine, stepEngine],
  fuel: [createFuel, stepFuel],
  ignition: [createIgnition, stepIgnition],
  cooling: [createCooling, stepCooling],
  clutch: [createClutch, stepClutch],
  gearbox: [createGearbox, stepGearbox],
  chain: [createChain, stepChain],
  suspension: [createSuspension, stepSuspension],
  steering: [createSteering, stepSteering],
  brakes: [createBrakes, stepBrakes],
}

// Mutable simulation state, shared by the 3D scenes (useFrame) and the SVG diagrams (rAF).
export const sims = Object.fromEntries(Object.entries(REGISTRY).map(([id, [create]]) => [id, create()]))

export function stepSim(lessonId, dt, controls) {
  REGISTRY[lessonId]?.[1](sims[lessonId], dt, controls)
}

export const simActions = {
  restart: () => restartBrakes(sims.brakes),
  resetCooling: () => Object.assign(sims.cooling, { temp: 25, thermo: 0, fan: false, history: [] }),
}

/** Re-render the calling component every animation frame while `active`. */
export function useSimTick(active = true) {
  const [, tick] = useReducer((x) => (x + 1) % 1e6, 0)
  useEffect(() => {
    if (!active) return
    let id
    const loop = () => {
      tick()
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [active])
}
