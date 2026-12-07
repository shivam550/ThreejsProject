import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { Part } from './Part'
import { rbox, cone, cylY, box } from './geo'
import { C } from '../theme'
import { prefersReducedMotion } from '../reducedMotion'

/** Toy-diorama plinth with soft contact shadows; children pop in on mount. */
export function Diorama({ size = 9.6, children, top = C.sand, props = [] }) {
  const g = useMemo(
    () => ({
      top: rbox(size, 0.5, size, 0.18),
      base: rbox(size + 0.3, 0.32, size + 0.3, 0.12),
    }),
    [size],
  )
  const pop = useRef()
  const t = useRef(prefersReducedMotion() ? 1 : 0)
  useFrame((_, dt) => {
    if (!pop.current || t.current >= 1) return
    t.current = Math.min(1, t.current + dt * 2.2)
    const k = 1 - Math.pow(1 - t.current, 3)
    const over = Math.sin(t.current * Math.PI) * 0.04
    pop.current.scale.setScalar(0.86 + 0.14 * k + over)
    pop.current.position.y = (1 - k) * -0.6
  })

  return (
    <group ref={pop} scale={prefersReducedMotion() ? 1 : 0.86}>
      <Part geometry={g.top} color={top} position={[0, -0.25, 0]} />
      <Part geometry={g.base} color={C.sandDark} position={[0, -0.62, 0]} />
      <ContactShadows
        position={[0, 0.012, 0]}
        scale={size}
        blur={2.4}
        far={7}
        opacity={0.38}
        resolution={512}
        color={C.ink}
      />
      {props.map((p, i) => (
        <Prop key={i} {...p} />
      ))}
      {children}
    </group>
  )
}

const propGeo = {
  cone: cone(0.24, 0.62),
  coneBase: box(0.6, 0.06, 0.6),
  coneStripe: cylY(0.155, 0.08, 20, 0.175),
  crate: rbox(0.7, 0.55, 0.55, 0.05),
  crateLid: box(0.76, 0.06, 0.6),
  can: cylY(0.18, 0.42, 18),
  canSpout: cylY(0.035, 0.32, 8, 0.05),
  bolt: cylY(0.09, 0.08, 6),
  tuft: cone(0.12, 0.34, 6),
  tyre: new THREE.TorusGeometry(0.4, 0.15, 12, 28).rotateX(Math.PI / 2),
}

/** Small decorative props for the diorama corners. */
function Prop({ type, position, rotation = 0 }) {
  const rot = [0, rotation, 0]
  if (type === 'cone')
    return (
      <group position={position} rotation={rot}>
        <Part geometry={propGeo.coneBase} color={C.orange} position={[0, 0.03, 0]} />
        <Part geometry={propGeo.cone} color={C.orange} position={[0, 0.36, 0]} />
        <Part geometry={propGeo.coneStripe} color={C.white} position={[0, 0.36, 0]} outline={false} />
      </group>
    )
  if (type === 'crate')
    return (
      <group position={position} rotation={rot}>
        <Part geometry={propGeo.crate} color={C.red} position={[0, 0.28, 0]} />
        <Part geometry={propGeo.crateLid} color={C.charcoal} position={[0, 0.58, 0]} />
      </group>
    )
  if (type === 'can')
    return (
      <group position={position} rotation={rot}>
        <Part geometry={propGeo.can} color={C.teal} position={[0, 0.21, 0]} />
        <Part geometry={propGeo.canSpout} color={C.mustard} position={[0.1, 0.5, 0]} rotation={[0, 0, -0.6]} />
      </group>
    )
  if (type === 'tyres')
    return (
      <group position={position} rotation={rot}>
        <Part geometry={propGeo.tyre} color={C.rubber} position={[0, 0.15, 0]} />
        <Part geometry={propGeo.tyre} color={C.rubber} position={[0.04, 0.44, 0.03]} />
        <Part geometry={propGeo.tyre} color={C.rubber} position={[-0.02, 0.73, 0.01]} />
      </group>
    )
  if (type === 'grass')
    return (
      <group position={position} rotation={rot}>
        <Part geometry={propGeo.tuft} color={C.green} position={[0, 0.17, 0]} ow={2} />
        <Part geometry={propGeo.tuft} color={C.green} position={[0.16, 0.13, 0.08]} scale={0.75} ow={2} />
        <Part geometry={propGeo.tuft} color={C.green} position={[-0.12, 0.12, 0.12]} scale={0.65} ow={2} />
      </group>
    )
  if (type === 'bolts')
    return (
      <group position={position} rotation={rot}>
        {[
          [0, 0],
          [0.25, 0.12],
          [0.08, 0.3],
        ].map(([x, z], i) => (
          <Part key={i} geometry={propGeo.bolt} color={C.steel} position={[x, 0.04, z]} ow={2} />
        ))}
      </group>
    )
  return null
}
