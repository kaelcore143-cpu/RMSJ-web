import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, MathUtils, MeshStandardMaterial,
  PerspectiveCamera, Quaternion, Vector3,
} from 'three'
import { director, stageAt } from './director'
import {
  buildIndex, COUNT, DISTANCE, flapWeight, gearbox, gull, KEYS, poseGearbox, scatterIntro, VERTS,
  type Formation, type Key,
} from './formations'

const { damp, lerp, clamp, degToRad } = MathUtils
const STAGGER = 0.45
const FOV = 30
const VIEW_H = 2 * DISTANCE * Math.tan(degToRad(FOV / 2))

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Retraso, dirección de desvío y eje de giro propios de cada pieza. */
const traits = Array.from({ length: COUNT }, (_, i) => {
  const h = (n: number) => Math.abs(Math.sin((i + 1) * n) * 43758.5453) % 1
  return {
    delay: h(12.9898) * STAGGER,
    drift: new Vector3(h(78.233) - 0.5, h(37.719) - 0.5, h(4.581)).normalize().multiplyScalar(1.1),
    axis: new Vector3(h(9.17) - 0.5, h(63.7) - 0.5, h(25.3) - 0.5).normalize(),
    turn: 0.6 + h(51.3) * 1.4,
  }
})

function createMaterial() {
  const m = new MeshStandardMaterial({ vertexColors: true, flatShading: true, side: DoubleSide, envMapIntensity: 0.9 })
  // Rugosidad, metalicidad y emisión por pieza en un único draw call.
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat;\nvarying vec3 vMat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMat;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vMat.z;')
  }
  return m
}

function frameFor(key: Key, w: number, h: number) {
  const tall = w / h < 0.95
  const base = tall ? key.tall : key.wide
  // Móviles muy bajos: la escena se encoge bajo la cabecera para no pisar el texto.
  const r = tall && h < 700 && key.tall.y > 0 ? { ...base, y: 0.48, h: base.h * 0.66 } : base
  return {
    x: r.x, y: r.y,
    zoom: Math.min((VIEW_H * (w / h) * r.w) / key.size[0], (VIEW_H * r.h) / key.size[1]),
  }
}

export function Swarm() {
  const { size, invalidate } = useThree()
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const state = useRef({
    stage: stageAt(window.scrollY), px: 0, py: 0, tx: 0, ty: 0, touch: true, burst: 0, carrier: 0,
    glow: new Float32Array(COUNT).fill(1),
  })

  const { geometry, position, color, mat } = useMemo(() => {
    const geometry = new BufferGeometry()
    const attr = (n: number) => new BufferAttribute(new Float32Array(COUNT * VERTS * n), n).setUsage(DynamicDrawUsage)
    const position = attr(3)
    const color = attr(3)
    const mat = attr(3)
    geometry.setAttribute('position', position)
    geometry.setAttribute('color', color)
    geometry.setAttribute('aMat', mat)
    geometry.setIndex(buildIndex())
    return { geometry, position, color, mat }
  }, [])
  const material = useMemo(createMaterial, [])
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])

  useEffect(() => {
    director.invalidate = invalidate
    const move = (e: PointerEvent) => {
      const s = state.current
      s.touch = e.pointerType === 'touch'
      if (s.touch) return
      s.tx = (e.clientX / window.innerWidth) * 2 - 1
      s.ty = 1 - (e.clientY / window.innerHeight) * 2
    }
    const scroll = () => { if (director.reduced) invalidate() }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      director.invalidate = () => {}
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scroll)
    }
  }, [invalidate])

  const t = useMemo(() => ({
    p: new Vector3(), v: new Vector3(), q: new Quaternion(), q2: new Quaternion(), spin: new Quaternion(), hit: new Vector3(), dir: new Vector3(),
  }), [])

  useFrame(({ clock }, rawDt) => {
    const s = state.current
    const dt = Math.min(rawDt, 0.05)
    const time = clock.elapsedTime
    const still = director.reduced

    // --- posición en la secuencia
    const target = stageAt(window.scrollY)
    if (still) s.stage = Math.round(target)
    else if (Math.abs(target - s.stage) > 2.2) s.stage = target
    else s.stage = damp(s.stage, target, 7, dt)

    let from: Formation
    let to: Formation
    let mix: number
    const k0 = clamp(Math.floor(s.stage + 1e-4), 0, KEYS.length - 1)
    const k1 = Math.min(k0 + 1, KEYS.length - 1)
    const frac = clamp(s.stage - k0, 0, 1)
    if (director.intro < 1 && !still) {
      from = scatterIntro; to = KEYS[0].form; mix = director.intro
    } else {
      from = KEYS[k0].form; to = KEYS[k1].form; mix = frac
    }

    const gearWeight = (from === gearbox ? 1 - mix : 0) + (to === gearbox ? mix : 0)
    if (gearWeight > 0) {
      // Solo avanza con la formación completa; así no hay saltos al deshacerse.
      if (gearWeight > 0.999 && !still) s.carrier += dt * 0.22
      poseGearbox(gearbox, s.carrier)
    }
    const gullWeight = (from === gull ? 1 - mix : 0) + (to === gull ? mix : 0)

    // --- cámara
    const ease01 = MathUtils.smoothstep(frac, 0, 1)
    const a = frameFor(KEYS[k0], size.width, size.height)
    const b = frameFor(KEYS[k1], size.width, size.height)
    if (!still) {
      if (s.touch) { s.tx = Math.sin(time * 0.45) * 0.5; s.ty = Math.sin(time * 0.31) * 0.35 }
      s.px = damp(s.px, s.tx, 4, dt)
      s.py = damp(s.py, s.ty, 4, dt)
    }
    const yaw = degToRad(lerp(KEYS[k0].yaw, KEYS[k1].yaw, ease01) + s.px * 13)
    const pitch = degToRad(lerp(KEYS[k0].pitch, KEYS[k1].pitch, ease01) - s.py * 8)
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * DISTANCE, Math.sin(pitch) * DISTANCE, Math.cos(yaw) * Math.cos(pitch) * DISTANCE,
    )
    camera.lookAt(0, 0, 0)
    camera.zoom = Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), ease01))
    const cx = lerp(a.x, b.x, ease01)
    const cy = lerp(a.y, b.y, ease01)
    // Desplazamiento de lente: mueve la imagen sin deformar la perspectiva.
    camera.setViewOffset(size.width, size.height, (-cx * size.width) / 2, (cy * size.height) / 2, size.width, size.height)
    camera.updateMatrixWorld()

    // --- cursor sobre el plano central de la escena
    let hover = false
    if (!s.touch && !still) {
      t.hit.set(s.px, s.py, 0.5).unproject(camera).sub(camera.position).normalize()
      t.dir.copy(camera.position).negate().normalize()
      t.hit.multiplyScalar(DISTANCE / t.hit.dot(t.dir)).add(camera.position)
      hover = true
    }
    s.burst = still ? director.burst : damp(s.burst, director.burst, 6, dt)

    const flap = still ? 0 : Math.sin(time * 1.15) * 0.32 * gullWeight
    const P = position.array as Float32Array
    const C = color.array as Float32Array
    const M = mat.array as Float32Array

    for (let i = 0; i < COUNT; i++) {
      const tr = traits[i]
      const e = mix <= 0 ? 0 : mix >= 1 ? 1 : ease(clamp(mix * (1 + STAGGER) - tr.delay, 0, 1))
      const arc = Math.sin(e * Math.PI)
      const i3 = i * 3

      t.p.fromArray(from.pos, i3).lerp(t.v.fromArray(to.pos, i3), e).addScaledVector(tr.drift, arc)
      t.q.fromArray(from.quat, i * 4).slerp(t.q2.fromArray(to.quat, i * 4), e)
      if (arc > 0.001) t.q.premultiply(t.spin.setFromAxisAngle(tr.axis, arc * tr.turn))

      if (s.burst > 0.001) {
        t.p.multiplyScalar(1 + s.burst * 0.16).addScaledVector(tr.drift, s.burst * 0.28)
        t.q.premultiply(t.spin.setFromAxisAngle(tr.axis, s.burst * 0.35 * tr.turn))
      }
      // Las piezas cercanas al cursor se adelantan hacia la cámara.
      if (hover) {
        const d = t.v.copy(t.p).sub(t.hit).length()
        if (d < 1.3) {
          const f = (1 - d / 1.3) ** 2
          t.p.addScaledVector(t.v.normalize(), f * 0.12).addScaledVector(t.dir, -f * 0.32)
        }
      }

      const on = director.tag === null || to.tag[i] === director.tag || from.tag[i] === director.tag
      const goal = on ? 1 : 0.13
      const g = (s.glow[i] = still ? goal : damp(s.glow[i], goal, 9, dt))
      const lift = director.tag !== null && on ? 1.25 : 1

      for (let v = 0; v < VERTS; v++) {
        const n = i * VERTS + v
        const o = n * 3
        t.v.set(
          lerp(from.local[o], to.local[o], e), lerp(from.local[o + 1], to.local[o + 1], e), lerp(from.local[o + 2], to.local[o + 2], e),
        ).applyQuaternion(t.q).add(t.p)
        if (flap !== 0 && flapWeight[n] !== 0) {
          // Aleteo a lo largo del rayo de cámara: cambia el volumen, no la silueta.
          const dz = flap * flapWeight[n]
          const k = (DISTANCE - t.v.z - dz) / (DISTANCE - t.v.z)
          t.v.set(t.v.x * k, t.v.y * k, t.v.z + dz)
        }
        t.v.toArray(P, o)
        C[o] = lerp(from.color[o], to.color[o], e) * g
        C[o + 1] = lerp(from.color[o + 1], to.color[o + 1], e) * g
        C[o + 2] = lerp(from.color[o + 2], to.color[o + 2], e) * g
        M[o] = lerp(from.mat[i3], to.mat[i3], e)
        M[o + 1] = lerp(from.mat[i3 + 1], to.mat[i3 + 1], e)
        M[o + 2] = lerp(from.mat[i3 + 2], to.mat[i3 + 2], e) * lift
      }
    }
    position.needsUpdate = color.needsUpdate = mat.needsUpdate = true
  })

  return <mesh geometry={geometry} material={material} frustumCulled={false} />
}
