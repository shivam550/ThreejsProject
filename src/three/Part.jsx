import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../store'
import { interaction } from './interaction'
import {
  makeToonMaterial,
  makeOutlineMaterial,
  getOutlineGeometry,
  ACCENT_COLOR,
  INK_SRGB,
  ACCENT_SRGB,
} from './toon'

const tmp = new THREE.Color()
const WHITE = new THREE.Color('#ffffff')

/**
 * A toon-shaded mesh with an inverted-hull outline. If `part` is set it is clickable,
 * highlights on hover/selection and stays in sync with the diagram + side panel.
 */
export function Part({
  geometry,
  color = '#ffffff',
  part,
  outline = true,
  ow = 3,
  opacity = 1,
  glow,
  tint,
  ref,
  position,
  rotation,
  scale,
  visible,
  children,
}) {
  const selected = useStore((s) => (part ? s.selectedPart === part : false))
  const hovered = useStore((s) => (part ? s.hoveredPart === part : false))

  const mat = useMemo(() => makeToonMaterial(color, { opacity }), [color, opacity])
  const omat = useMemo(() => makeOutlineMaterial(ow), [ow])
  const ogeo = useMemo(() => (outline ? getOutlineGeometry(geometry) : null), [geometry, outline])

  useEffect(() => () => mat.dispose(), [mat])
  useEffect(() => () => omat.dispose(), [omat])

  useEffect(() => {
    omat.uniforms.uColor.value.copy(selected ? ACCENT_SRGB : INK_SRGB)
    omat.uniforms.uThickness.value = selected ? ow + 1.6 : ow
  }, [selected, omat, ow])

  useFrame(({ clock }) => {
    tmp.setRGB(0, 0, 0)
    if (selected) tmp.copy(ACCENT_COLOR).multiplyScalar(0.2 + 0.12 * Math.sin(clock.elapsedTime * 5))
    else if (hovered) tmp.copy(WHITE).multiplyScalar(0.12)
    if (glow) {
      const g = glow()
      if (g) tmp.add(g)
    }
    if (!mat.emissive.equals(tmp)) mat.emissive.copy(tmp)
    if (tint) {
      const c = tint()
      if (!mat.color.equals(c)) mat.color.copy(c)
    }
  })

  const handlers = part
    ? {
        onPointerOver: (e) => {
          e.stopPropagation()
          if (interaction.dragging) return
          useStore.getState().setHovered(part)
          document.body.style.cursor = 'pointer'
        },
        onPointerOut: () => {
          if (useStore.getState().hoveredPart === part) useStore.getState().setHovered(null)
          document.body.style.cursor = ''
        },
        onClick: (e) => {
          if (e.delta > 6) return
          e.stopPropagation()
          useStore.getState().selectPart(part)
        },
      }
    : {}

  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale} visible={visible}>
      <mesh geometry={geometry} material={mat} {...handlers} />
      {ogeo && <mesh geometry={ogeo} material={omat} />}
      {children}
    </group>
  )
}
