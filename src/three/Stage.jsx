import { Suspense, lazy, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraRig } from './CameraRig'
import { outlineResolution } from './toon'
import { interaction } from './interaction'
import { useStore, stageCamera } from '../store'
import { stepSim, sims } from '../sim'
import { getLesson } from '../lessons'
import { audioTick } from '../audio'

// Every file in src/scenes/ is picked up automatically; lessons.js names the one it uses.
const sceneFiles = import.meta.glob('../scenes/*.jsx')
const sceneCache = {}
const getScene = (name) => (sceneCache[name] ??= lazy(sceneFiles[`../scenes/${name}.jsx`]))
const GarageScene = lazy(() => import('../garage/GarageScene'))

function OutlineSync() {
  const size = useThree((s) => s.size)
  useEffect(() => {
    outlineResolution.value.set(size.width, size.height)
  }, [size])
  return null
}

/** Steps the active lesson's simulation before the scenes read it. */
function SimDriver() {
  useFrame((_, dt) => {
    const { lessonId, controls } = useStore.getState()
    stepSim(lessonId, Math.min(dt, 1 / 20), controls[lessonId])
    audioTick(lessonId, sims[lessonId], controls[lessonId])
  }, -1)
  return null
}

export default function Stage({ offset }) {
  const lessonId = useStore((s) => s.lessonId)
  const page = useStore((s) => s.page)
  const cam = useStore(stageCamera)
  const garage = page === 'garage'
  const Scene = garage ? GarageScene : getScene(getLesson(lessonId).scene)

  return (
    <Canvas
      orthographic
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [20, 20, 20], zoom: 60, near: -100, far: 200 }}
      onPointerMissed={() => {
        if (interaction.lastDragDistance < 5) useStore.getState().selectPart(null)
      }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <OutlineSync />
      {!garage && <SimDriver />}
      <CameraRig targetY={cam.y} offset={offset} />
      <ambientLight intensity={1.3} />
      <directionalLight position={[-4.5, 10, 2.5]} intensity={2.1} />
      <Suspense fallback={null}>
        <Scene key={garage ? 'garage' : lessonId} />
      </Suspense>
    </Canvas>
  )
}
