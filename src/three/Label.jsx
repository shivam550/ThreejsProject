import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useStore, exploreKey } from '../store'

/** Floating label chip pinned to a part. Clicking it selects the part. */
export function Label({ part, text, position = [0, 0, 0], stem = 26 }) {
  const showLabels = useStore((s) => s.showLabels)
  const selected = useStore((s) => s.selectedPart === part)
  const hovered = useStore((s) => s.hoveredPart === part)
  const explored = useStore((s) => (s.explored[exploreKey(s)] || []).includes(part))
  const anchor = useRef()

  // Click-to-zoom: when this part becomes selected, glide the camera to it.
  useEffect(() => {
    if (!selected || !anchor.current || !useStore.getState().autoFocus) return
    const t = setTimeout(() => {
      if (anchor.current) useStore.getState().focusPoint(anchor.current.getWorldPosition(new THREE.Vector3()))
    }, 30)
    return () => clearTimeout(t)
  }, [selected])

  return (
    <group ref={anchor} position={position}>
      {(showLabels || selected) && (
    <Html zIndexRange={[30, 10]} style={{ pointerEvents: 'none' }}>
      <div className="pin" style={{ '--stem': `${stem}px` }}>
        <button
          className={`chip ${selected ? 'chip--on' : ''} ${hovered ? 'chip--hover' : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            useStore.getState().selectPart(part)
          }}
          onPointerEnter={() => useStore.getState().setHovered(part)}
          onPointerLeave={() => useStore.getState().setHovered(null)}
          onFocus={() => useStore.getState().setHovered(part)}
          onBlur={() => useStore.getState().setHovered(null)}
          aria-pressed={selected}
          aria-label={`${text.toLowerCase()}${explored ? ', explored' : ''}`}
        >
          {explored && <span className="chip-check" aria-hidden>✓</span>}
          {text}
        </button>
        <span className="pin-stem" />
        <span className="pin-dot" />
      </div>
    </Html>
      )}
    </group>
  )
}

/** Live value chip ("6,000 rpm"). `get` returns a string, `tone` returns '', 'warn' or 'hot'. */
export function ValueChip({ position = [0, 0, 0], get, tone, caption, stem = 18 }) {
  const textRef = useRef()
  const boxRef = useRef()
  useFrame(() => {
    const v = get()
    if (textRef.current && textRef.current.textContent !== v) textRef.current.textContent = v
    if (boxRef.current && tone) {
      const t = tone() || ''
      if (boxRef.current.dataset.tone !== t) boxRef.current.dataset.tone = t
    }
  })
  return (
    <Html position={position} zIndexRange={[40, 20]} style={{ pointerEvents: 'none' }}>
      <div className="pin" style={{ '--stem': `${stem}px` }}>
        <div ref={boxRef} className="vchip" data-tone="">
          {caption && <span className="vchip-cap">{caption}</span>}
          <span ref={textRef} className="vchip-val">
            {get()}
          </span>
        </div>
        <span className="pin-stem pin-stem--dark" />
        <span className="pin-dot pin-dot--dark" />
      </div>
    </Html>
  )
}
