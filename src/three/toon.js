import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { C, ACCENT } from '../theme'

let gradient = null
/** 3-band gradient map for MeshToonMaterial. */
export function getGradient() {
  if (!gradient) {
    const data = new Uint8Array([105, 178, 255])
    gradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
  }
  return gradient
}

/** Shared screen-resolution uniform (CSS px) so outline width stays constant on screen. */
export const outlineResolution = { value: new THREE.Vector2(1280, 800) }

const smoothCache = new WeakMap()
/** Copy of the geometry with merged vertices + averaged normals, so the inverted hull has no cracks. */
export function getOutlineGeometry(geo) {
  let g = smoothCache.get(geo)
  if (!g) {
    const c = new THREE.BufferGeometry()
    c.setAttribute('position', geo.getAttribute('position').clone())
    if (geo.index) c.setIndex(geo.index.clone())
    g = mergeVertices(c, 1e-4)
    g.computeVertexNormals()
    smoothCache.set(geo, g)
  }
  return g
}

/** Shader colours bypass the colour-space conversion, so feed sRGB values straight in. */
export function srgbColor(hex) {
  const c = new THREE.Color(hex)
  c.convertLinearToSRGB()
  return c
}

export function makeOutlineMaterial(thickness = 3, color = C.ink, { depthTest = true } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: srgbColor(color) },
      uThickness: { value: thickness },
      uOpacity: { value: 1 },
      uResolution: outlineResolution,
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      uniform vec2 uResolution;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 nrm = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          nrm = mat3(instanceMatrix) * nrm;
        #endif
        vec4 clip = projectionMatrix * modelViewMatrix * p;
        vec3 n = normalize(normalMatrix * nrm);
        vec2 d = n.xy;
        float l = length(d);
        d = l > 1e-4 ? d / l : vec2(0.0);
        clip.xy += d * uThickness * 2.0 / uResolution * clip.w;
        gl_Position = clip;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() { gl_FragColor = vec4(uColor, uOpacity); }
    `,
    side: THREE.BackSide,
    depthTest,
    transparent: !depthTest,
  })
}

export function makeToonMaterial(color, opts = {}) {
  const { opacity = 1, depthTest = true } = opts
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getGradient(),
    transparent: opacity < 1 || !depthTest,
    opacity,
    depthWrite: opacity >= 1,
    depthTest,
  })
}

export const ACCENT_COLOR = new THREE.Color(ACCENT)
export const INK_SRGB = srgbColor(C.ink)
export const ACCENT_SRGB = srgbColor(ACCENT)
