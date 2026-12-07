import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useStore, ZOOM_MIN, ZOOM_MAX } from '../store'
import { interaction } from './interaction'
import { prefersReducedMotion } from '../reducedMotion'

const ELEV = Math.atan(1 / Math.SQRT2) // true isometric elevation (35.26°)
const DIST = 40
const PAN_KEYS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }

const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')

/**
 * Orthographic isometric camera: drag / WASD to pan, Q/E to rotate 90°, wheel to zoom.
 * The goal view eases toward the store's view; interactions commit to undo/redo history.
 */
export function CameraRig({ targetY = 3, offset = [0, 0] }) {
  const { camera, gl, size } = useThree()
  const goal = useRef({ ...useStore.getState().view })
  const cur = useRef({ ...goal.current })
  const keys = useRef(new Set())
  const wheelTimer = useRef()
  const keyPanned = useRef(false)

  // External view changes (undo/redo/reset/toolbar) replace the goal.
  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        if (s.viewRev !== prev.viewRev) goal.current = { ...s.view }
      }),
    [],
  )

  const baseZoom = () => Math.min(size.width / 9.5, size.height / 13)

  useEffect(() => {
    const el = gl.domElement
    let down = null
    let last = null

    const pxToWorld = () => 1 / (cur.current.zoom * baseZoom())

    const onDown = (e) => {
      if (e.button !== 0 && e.button !== 1) return
      down = { x: e.clientX, y: e.clientY }
      last = { ...down }
      interaction.lastDragDistance = 0
    }
    const onMove = (e) => {
      if (!down) return
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      last = { x: e.clientX, y: e.clientY }
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      interaction.lastDragDistance = dist
      if (dist > 4 && !interaction.dragging) {
        interaction.dragging = true
        el.style.cursor = 'grabbing'
        try {
          el.setPointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
      }
      if (!interaction.dragging) return
      const k = pxToWorld()
      const a = goal.current.angle
      const rx = Math.cos(a)
      const rz = -Math.sin(a)
      const fx = -Math.sin(a)
      const fz = -Math.cos(a)
      const v = k / Math.sin(ELEV)
      goal.current.x += -rx * dx * k + fx * dy * v
      goal.current.z += -rz * dx * k + fz * dy * v
      cur.current.x = goal.current.x
      cur.current.z = goal.current.z
    }
    const onUp = () => {
      if (interaction.dragging) {
        useStore.getState().commitView(goal.current)
        el.style.cursor = ''
      }
      // keep `dragging` true until after the click event fires
      setTimeout(() => (interaction.dragging = false), 0)
      down = null
    }
    const onWheel = (e) => {
      e.preventDefault()
      const g = goal.current
      g.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, g.zoom * Math.exp(-e.deltaY * 0.0015)))
      clearTimeout(wheelTimer.current)
      wheelTimer.current = setTimeout(() => useStore.getState().commitView(goal.current), 250)
    }
    const onKeyDown = (e) => {
      if (isTyping(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'KeyQ' || e.code === 'KeyE') {
        if (e.repeat) return
        goal.current.angle += e.code === 'KeyQ' ? -Math.PI / 2 : Math.PI / 2
        useStore.getState().commitView(goal.current)
        return
      }
      if (PAN_KEYS[e.code]) {
        if (e.code.startsWith('Arrow')) e.preventDefault()
        keys.current.add(e.code)
      }
    }
    const onKeyUp = (e) => {
      keys.current.delete(e.code)
      if (keys.current.size === 0 && keyPanned.current) {
        keyPanned.current = false
        useStore.getState().commitView(goal.current)
      }
    }
    const onBlur = () => keys.current.clear()

    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, size.width, size.height])

  useFrame((_, dt) => {
    const g = goal.current
    const c = cur.current

    if (keys.current.size) {
      let mx = 0
      let my = 0
      for (const k of keys.current) {
        mx += PAN_KEYS[k][0]
        my += PAN_KEYS[k][1]
      }
      const sp = (7 * dt) / g.zoom
      const a = g.angle
      g.x += (Math.cos(a) * mx - Math.sin(a) * my) * sp
      g.z += (-Math.sin(a) * mx - Math.cos(a) * my) * sp
      keyPanned.current = true
    }

    const k = prefersReducedMotion() ? 1 : 1 - Math.exp(-dt * 9)
    c.x += (g.x - c.x) * k
    c.z += (g.z - c.z) * k
    c.zoom += (g.zoom - c.zoom) * k
    c.angle += (g.angle - c.angle) * k

    const cosE = Math.cos(ELEV)
    camera.position.set(
      c.x + Math.sin(c.angle) * cosE * DIST,
      targetY + Math.sin(ELEV) * DIST,
      c.z + Math.cos(c.angle) * cosE * DIST,
    )
    camera.lookAt(c.x, targetY, c.z)
    camera.zoom = c.zoom * baseZoom()
    camera.near = -100
    camera.far = 200
    camera.setViewOffset(size.width, size.height, offset[0], offset[1], size.width, size.height)
    camera.updateProjectionMatrix()
    useStore.getState().cameraAngle !== c.angle && setAngle(c.angle)
  })

  return null
}

// Throttled compass update (the toolbar compass needle follows the camera).
let lastAngle = 0
function setAngle(a) {
  if (Math.abs(a - lastAngle) < 0.004) return
  lastAngle = a
  useStore.setState({ cameraAngle: a })
}
