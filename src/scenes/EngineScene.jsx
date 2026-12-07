import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Diorama } from '../three/Diorama'
import { Part } from '../three/Part'
import { Label, ValueChip } from '../three/Label'
import { Flow } from '../three/Flow'
import {
  annulusSectorY,
  cylX,
  cylY,
  cylZ,
  rbox,
  box,
  tube,
  gearX,
  camLobeX,
  crankWebX,
  springY,
} from '../three/geo'
import { makeToonMaterial } from '../three/toon'
import { C, FLOW } from '../theme'
import { sims } from '../sim'
import { ENGINE, STROKES, STROKE_COLORS, pistonPinY, camAngle } from '../sim/engine'
import { fmt } from '../sim/util'
import { useStore } from '../store'

const D = Math.PI / 180
const CUT0 = 45 * D // cutaway: keep the half of each shell facing away from the camera
const CUT1 = 225 * D
const TILT = 20 * D
const CAM_Y = 1.73 // cam centre, in the valve's local frame

const RUNNER = [
  [0, 4.88, -2.05],
  [0, 4.82, -1.35],
  [0, 4.6, -0.8],
  [0, 4.38, -0.45],
]
const HEADER = [
  [0, 4.4, 0.45],
  [0, 4.66, 1.0],
  [-0.55, 4.3, 1.6],
  [-1.5, 3.2, 2.0],
  [-1.95, 1.7, 2.25],
  [-2.1, 0.85, 2.6],
  [-2.1, 0.8, 2.9],
]

function makeGeo() {
  const { L, MAX_LIFT, intake } = ENGINE
  return {
    cylWall: annulusSectorY(0.62, 0.78, CUT0, CUT1, 2.1),
    fin: annulusSectorY(0.77, 1.12, CUT0, CUT1, 0.07),
    headWall: annulusSectorY(0.62, 1.05, CUT0, CUT1, 0.75),
    headFin: annulusSectorY(1.04, 1.26, CUT0, CUT1, 0.07),
    piston: cylY(0.6, 0.62, 36),
    ring: new THREE.TorusGeometry(0.6, 0.022, 6, 36).rotateX(Math.PI / 2),
    pin: cylX(0.11, 0.86),
    rod: rbox(0.2, L - 0.2, 0.15, 0.05),
    rodBig: cylX(0.25, 0.2),
    rodSmall: cylX(0.17, 0.18),
    mainShaft: cylX(0.16, 2.9),
    web: crankWebX(0.55, 0.24, 0.72, 0.13),
    crankPin: cylX(0.13, 0.44),
    flywheel: cylX(0.82, 0.22, 40),
    flyMark: box(0.16, 0.34, 0.2),
    crankSprocket: gearX(0.3, 14, 0.1, 0, 0.06),
    camSprocket: gearX(0.45, 28, 0.08, 0, 0.06),
    camshaft: cylX(0.07, 1.5),
    camLobe: camLobeX(0.18, MAX_LIFT, intake.dur, 0.22),
    valveHead: cylY(0.08, 0.12, 24, 0.24),
    valveStem: cylY(0.04, 1.35, 10),
    retainer: cylY(0.15, 0.04, 16),
    bucket: cylY(0.16, 0.16, 20),
    spring: springY(0.13, 5, 1, 0.022),
    plugTip: cylY(0.035, 0.16, 8),
    plugBody: cylY(0.1, 0.4, 16),
    plugHex: cylY(0.18, 0.18, 6),
    plugInsulator: cylY(0.07, 0.45, 16, 0.1),
    plugCap: cylY(0.13, 0.4, 16),
    spark: new THREE.IcosahedronGeometry(0.2, 0),
    gas: cylY(0.58, 1, 36),
    runner: tube(RUNNER, 0.2),
    throttleBody: cylZ(0.3, 0.62),
    pulley: cylX(0.22, 0.08),
    pulleyArm: box(0.06, 0.44, 0.08),
    airbox: rbox(1.25, 1.05, 0.95, 0.12),
    airboxLid: rbox(1.35, 0.14, 1.05, 0.05),
    injector: cylY(0.07, 0.5, 12),
    header: tube(HEADER, 0.17),
    muffler: cylZ(0.42, 1.5, 28),
    mufflerCap: cylZ(0.44, 0.1, 28),
    mufflerTip: cylZ(0.18, 0.34, 16),
    caseBack: rbox(2.6, 2.0, 0.18, 0.05),
    caseSide: rbox(0.18, 2.0, 2.2, 0.05),
    sump: rbox(2.7, 0.42, 2.4, 0.1),
    oil: box(2.3, 0.06, 2.0),
    pump: rbox(0.45, 0.42, 0.45, 0.06),
  }
}

export default function EngineScene() {
  const G = useMemo(makeGeo, [])
  const s = sims.engine
  const throttle = useStore((st) => st.controls.engine.throttle)

  const crank = useRef()
  const rod = useRef()
  const piston = useRef()
  const gas = useRef()
  const spark = useRef()
  const inValve = useRef()
  const exValve = useRef()
  const inSpring = useRef()
  const exSpring = useRef()
  const inCam = useRef()
  const exCam = useRef()

  const gasMat = useMemo(() => {
    const m = makeToonMaterial(STROKE_COLORS[0], { opacity: 0.6 })
    m.depthWrite = false
    return m
  }, [])
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#FFF6B0' }), [])
  const gasColor = useMemo(() => new THREE.Color(), [])
  const hot = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }) => {
    const th = s.angle
    const pinY = ENGINE.CRANK_Y + ENGINE.R * Math.cos(th)
    const pinZ = ENGINE.R * Math.sin(th)
    const py = pistonPinY(th)

    crank.current.rotation.x = th
    piston.current.position.y = py
    rod.current.position.set(0, (pinY + py) / 2, pinZ / 2)
    rod.current.rotation.x = Math.atan2(-pinZ, py - pinY)

    // gas column between crown and roof
    const crown = py + ENGINE.CROWN
    const h = ENGINE.HEAD_Y - crown
    gas.current.position.y = crown + h / 2
    gas.current.scale.y = h
    gasColor.set(STROKE_COLORS[s.stroke])
    if (s.stroke === 1) gasColor.lerp(hot.set(STROKE_COLORS[1]).offsetHSL(0, 0, -0.08), 1 - h / 1.6)
    gasMat.color.lerp(gasColor, 0.2)
    gasMat.emissive.setRGB(s.burn * 0.9, s.burn * 0.35, 0)
    gasMat.opacity = 0.58 + s.burn * 0.3

    inValve.current.position.y = -s.inLift
    exValve.current.position.y = -s.exLift
    inSpring.current.scale.y = 1.36 - s.inLift - 0.75
    exSpring.current.scale.y = 1.36 - s.exLift - 0.75
    inCam.current.rotation.x = camAngle(th, ENGINE.intake)
    exCam.current.rotation.x = camAngle(th, ENGINE.exhaust)

    const sp = s.spark
    spark.current.visible = sp > 0
    if (sp) {
      const j = 0.8 + Math.random() * 0.6
      spark.current.scale.setScalar(j)
      spark.current.rotation.set(Math.random() * 6, Math.random() * 6, 0)
    }
    void clock
  })

  const headerGlow = useMemo(() => {
    const c = new THREE.Color()
    return () => c.setRGB(1, 0.35, 0.05).multiplyScalar(Math.min(0.35, (s.rpm / 12000) * 0.4))
  }, [s])

  const valveAssembly = (side) => {
    const isIn = side === 'in'
    const id = isIn ? 'intake' : 'exhaust'
    const color = isIn ? C.sky : C.copper
    return (
      <group position={[0, ENGINE.HEAD_Y, isIn ? -0.3 : 0.3]} rotation={[isIn ? -TILT : TILT, 0, 0]}>
        <group ref={isIn ? inValve : exValve}>
          <Part geometry={G.valveHead} color={color} part={id} position={[0, 0.06, 0]} />
          <Part geometry={G.valveStem} color={C.steel} part={id} position={[0, 0.79, 0]} ow={2} />
          <Part geometry={G.retainer} color={C.steelDark} part={id} position={[0, 1.36, 0]} ow={2} />
          <Part geometry={G.bucket} color={C.steel} part="camshaft" position={[0, 1.47, 0]} />
        </group>
        <Part ref={isIn ? inSpring : exSpring} geometry={G.spring} color={C.mint} part={id} position={[0, 0.75, 0]} ow={1.6} />
        <group ref={isIn ? inCam : exCam} position={[0, CAM_Y, 0]}>
          <Part geometry={G.camshaft} color={C.steelDark} part="camshaft" position={[0.2, 0, 0]} />
          <Part geometry={G.camLobe} color={C.purple} part="camshaft" />
          <Part geometry={G.camSprocket} color={C.purple} part="camshaft" position={[0.9, 0, 0]} ow={2} />
        </group>
      </group>
    )
  }

  return (
    <Diorama
      props={[
        { type: 'cone', position: [3.6, 0, 3.7] },
        { type: 'can', position: [3.85, 0, -3.6], rotation: 0.6 },
        { type: 'crate', position: [-3.7, 0, -3.8], rotation: 0.3 },
        { type: 'bolts', position: [3.4, 0, 1.0] },
        { type: 'grass', position: [-3.9, 0, 1.6] },
      ]}
    >
      {/* ── crankcase & sump */}
      <Part geometry={G.caseBack} color={C.steel} part="crankshaft" position={[0, 1.3, -1.1]} />
      <Part geometry={G.caseSide} color={C.steel} part="crankshaft" position={[-1.25, 1.3, 0]} />
      <Part geometry={G.sump} color={C.steelDark} part="sump" position={[0, 0.21, 0]} />
      <Part geometry={G.oil} color={FLOW.oil} part="sump" position={[0, 0.45, 0]} outline={false} />
      <Part geometry={G.pump} color={C.mustard} part="sump" position={[-0.7, 0.68, -0.6]} />

      {/* ── crankshaft (rotates as one) */}
      <group ref={crank} position={[0, ENGINE.CRANK_Y, 0]}>
        <Part geometry={G.mainShaft} color={C.steelDark} part="crankshaft" position={[-0.3, 0, 0]} />
        <Part geometry={G.web} color={C.steelDark} part="crankshaft" position={[-0.24, 0, 0]} />
        <Part geometry={G.web} color={C.steelDark} part="crankshaft" position={[0.24, 0, 0]} />
        <Part geometry={G.crankPin} color={C.steel} part="crankshaft" position={[0, ENGINE.R, 0]} />
        <Part geometry={G.flywheel} color={C.charcoal} part="crankshaft" position={[-1.5, 0, 0]} />
        <Part geometry={G.flyMark} color={C.mustard} part="crankshaft" position={[-1.62, 0.6, 0]} outline={false} />
        <Part geometry={G.crankSprocket} color={C.purple} part="camshaft" position={[0.9, 0, 0]} ow={2} />
      </group>

      {/* ── connecting rod */}
      <group ref={rod}>
        <Part geometry={G.rod} color={C.mustard} part="conrod" />
        <Part geometry={G.rodBig} color={C.mustard} part="conrod" position={[0, -ENGINE.L / 2, 0]} />
        <Part geometry={G.rodSmall} color={C.mustard} part="conrod" position={[0, ENGINE.L / 2, 0]} />
        <Label part="conrod" text="CON ROD" position={[0.12, -0.2, 0.1]} stem={14} />
      </group>

      {/* ── piston */}
      <group ref={piston}>
        <Part geometry={G.piston} color={C.red} part="piston" position={[0, 0.07, 0]} />
        {[0.3, 0.22, 0.14].map((y) => (
          <Part key={y} geometry={G.ring} color={C.charcoal} part="piston" position={[0, y, 0]} outline={false} />
        ))}
        <Part geometry={G.pin} color={C.steel} part="piston" />
        <Label part="piston" text="PISTON" position={[0.5, 0.2, 0.42]} stem={34} />
      </group>

      {/* ── combustion gas */}
      <mesh ref={gas} geometry={G.gas} material={gasMat} renderOrder={5} />

      {/* ── cylinder (cutaway) with cooling fins */}
      <Part geometry={G.cylWall} color={C.steel} part="cylinder" position={[0, 2.1, 0]} />
      {[2.28, 2.6, 2.92, 3.24, 3.56, 3.88].map((y) => (
        <Part key={y} geometry={G.fin} color={C.steel} part="cylinder" position={[0, y, 0]} ow={2} />
      ))}
      <Part geometry={G.headWall} color={C.steelDark} part="cylinder" position={[0, ENGINE.HEAD_Y, 0]} />
      {[4.42, 4.72].map((y) => (
        <Part key={y} geometry={G.headFin} color={C.steelDark} part="cylinder" position={[0, y, 0]} ow={2} />
      ))}

      {/* ── valvetrain */}
      {valveAssembly('in')}
      {valveAssembly('ex')}

      {/* ── spark plug */}
      <group position={[0, ENGINE.HEAD_Y, 0]}>
        <Part geometry={G.plugTip} color={C.steelDark} part="spark" position={[0, 0.02, 0]} ow={2} />
        <Part geometry={G.plugBody} color={C.steel} part="spark" position={[0, 0.3, 0]} />
        <Part geometry={G.plugHex} color={C.steel} part="spark" position={[0, 0.6, 0]} />
        <Part geometry={G.plugInsulator} color={C.white} part="spark" position={[0, 0.92, 0]} />
        <Part geometry={G.plugCap} color={C.red} part="spark" position={[0, 1.3, 0]} />
        <mesh ref={spark} geometry={G.spark} material={sparkMat} position={[0, -0.12, 0]} visible={false} renderOrder={6} />
      </group>

      {/* ── intake: airbox → throttle body → runner */}
      <Part geometry={G.airbox} color={C.sky} part="intake" position={[0, 4.95, -3.3]} />
      <Part geometry={G.airboxLid} color={C.charcoal} part="intake" position={[0, 5.52, -3.3]} />
      <Part geometry={G.throttleBody} color={C.steel} part="intake" position={[0, 4.88, -2.3]} />
      <group position={[0.34, 4.88, -2.3]} rotation={[-0.3 - throttle * 1.3, 0, 0]}>
        <Part geometry={G.pulley} color={C.charcoal} part="intake" />
        <Part geometry={G.pulleyArm} color={C.mustard} part="intake" position={[0.04, 0.2, 0]} ow={2} />
      </group>
      <Part geometry={G.runner} color={C.steelDark} part="intake" />
      <Part geometry={G.injector} color={C.red} part="intake" position={[0, 5.15, -1.55]} rotation={[0.5, 0, 0]} />

      {/* ── exhaust: header → silencer */}
      <Part geometry={G.header} color={C.copper} part="exhaust" glow={headerGlow} />
      <Part geometry={G.muffler} color={C.charcoal} part="exhaust" position={[-2.1, 0.8, 3.55]} />
      <Part geometry={G.mufflerCap} color={C.steel} part="exhaust" position={[-2.1, 0.8, 4.33]} />
      <Part geometry={G.mufflerTip} color={C.steelDark} part="exhaust" position={[-2.1, 0.8, 4.5]} />

      {/* ── flows */}
      <Flow
        points={[[0, 5.0, -3.5], [0, 4.9, -2.3], [0, 4.8, -1.3], [0, 4.5, -0.7], [0, 4.05, -0.3], [0, 3.75, 0]]}
        color={FLOW.fuel}
        speed={() => s.speeds.fuel}
        active={() => s.inLift > 0.004}
      />
      <Flow
        points={[[0, 3.8, 0.05], [0, 4.15, 0.35], ...HEADER.slice(1), [-2.1, 0.8, 4.75]]}
        color={FLOW.exhaust}
        speed={() => s.speeds.exhaust}
        active={() => s.exLift > 0.004}
        arrows={4}
      />
      <Flow
        points={[[0.8, 0.5, 0.75], [0, 0.5, 0.25], [-0.7, 0.55, -0.55], [-0.85, 1.2, -0.85], [-0.35, 1.22, -0.3]]}
        color={FLOW.oil}
        speed={() => s.speeds.oil}
        width={3}
        arrows={2}
      />
      <Flow
        points={[[-0.85, 1.2, -0.85], [-0.86, 3.2, -0.98], [-0.85, 5.2, -1.02], [-0.4, 5.83, -0.89]]}
        color={FLOW.oil}
        speed={() => s.speeds.oil}
        width={3}
        arrows={2}
      />
      <Flow
        points={[[0, 4.05, 0], [0, 3.3, 0], [0, 2.5, 0], [0, 1.8, 0]]}
        color={FLOW.force}
        speed={() => s.speeds.force}
        active={() => s.burn > 0}
        width={5}
        arrows={2}
        arrowScale={1.5}
      />
      <Flow
        closed
        points={[
          [0.9, 0.88, 0],
          [0.9, 1.2, 0.33],
          [0.9, 3.5, 0.92],
          [0.9, 5.83, 1.36],
          [0.9, 6.3, 0.89],
          [0.9, 5.95, 0],
          [0.9, 6.3, -0.89],
          [0.9, 5.83, -1.36],
          [0.9, 3.5, -0.92],
          [0.9, 1.2, -0.33],
        ]}
        color={FLOW.chain}
        speed={() => -s.speeds.chain}
        width={3}
        arrows={0}
        dash={0.09}
        gap={0.07}
      />

      {/* ── labels pinned to static parts */}
      <Label part="crankshaft" text="CRANKSHAFT" position={[0.55, 1.0, 0.5]} stem={20} />
      <Label part="cylinder" text="CYLINDER" position={[-0.85, 3.4, -0.85]} stem={20} />
      <Label part="intake" text="INTAKE" position={[0, 5.5, -3.0]} stem={22} />
      <Label part="exhaust" text="EXHAUST" position={[-1.95, 1.9, 2.25]} stem={22} />
      <Label part="camshaft" text="CAMSHAFT" position={[0.5, 6.15, 0.9]} stem={26} />
      <Label part="spark" text="SPARK PLUG" position={[0, 5.7, 0]} stem={46} />
      <Label part="sump" text="OIL SUMP" position={[1.1, 0.45, 1.1]} stem={20} />

      {/* ── live values */}
      <ValueChip
        position={[-1.6, 1.25, 0.55]}
        caption="ENGINE"
        get={() => `${fmt(Math.round(s.rpm / 10) * 10)} rpm`}
        tone={() => (s.rpm > 10000 ? 'hot' : '')}
      />
      <ValueChip
        position={[1.3, 4.3, -0.6]}
        caption="STROKE"
        get={() => STROKES[s.stroke]}
        tone={() => (s.stroke === 2 && s.burn > 0 ? 'hot' : s.stroke === 2 ? 'warn' : '')}
        stem={10}
      />
    </Diorama>
  )
}
