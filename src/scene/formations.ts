import { Color, MathUtils, Quaternion, Vector3 } from 'three'
import raw from '../data/gull.json'

/**
 * Cada pieza es un prisma con la misma topología: dos bordes (A y B) de 7 puntos,
 * delante y detrás. Al compartir topología, una faceta de la gaviota puede
 * convertirse en un panel, un nodo o un diente de engranaje sin cambiar de malla.
 *
 * Orden de vértices: frente A 0-6 · frente B 7-13 · dorso A 14-20 · dorso B 21-27
 */
interface Piece { id: string; group: string; s: number[][]; c: string[][] }
const pieces = raw as Piece[]

export const COUNT = pieces.length
export const STATIONS = 7
export const VERTS = STATIONS * 4
/** Distancia de cámara para la que la escultura proyecta la silueta exacta del logo. */
export const DISTANCE = 16

export interface Formation {
  pos: Float32Array
  quat: Float32Array
  local: Float32Array
  color: Float32Array
  /** rugosidad, metalicidad, emisión */
  mat: Float32Array
  tag: Int8Array
}

type P2 = [number, number]
interface Shape { a: P2[]; b: P2[]; depth: number }
interface Look { color: string; rough: number; metal: number; glow: number }

const BRAND = { crimson: '#b30000', scarlet: '#e62000', flame: '#ff4500', white: '#ffffff' }

const blank = (): Formation => ({
  pos: new Float32Array(COUNT * 3),
  quat: new Float32Array(COUNT * 4).map((_, i) => (i % 4 === 3 ? 1 : 0)),
  local: new Float32Array(COUNT * VERTS * 3),
  color: new Float32Array(COUNT * VERTS * 3),
  mat: new Float32Array(COUNT * 3),
  tag: new Int8Array(COUNT).fill(-1),
})

const tmpColor = new Color()

function put(f: Formation, i: number, shape: Shape, pos: [number, number, number], look: Look, tag = -1, q?: Quaternion) {
  f.pos.set(pos, i * 3)
  if (q) f.quat.set([q.x, q.y, q.z, q.w], i * 4)
  f.mat.set([look.rough, look.metal, look.glow], i * 3)
  f.tag[i] = tag
  tmpColor.set(look.color)
  for (let v = 0; v < VERTS; v++) {
    const edge = Math.floor(v / STATIONS)
    const [x, y] = (edge % 2 ? shape.b : shape.a)[v % STATIONS]
    const o = (i * VERTS + v) * 3
    f.local.set([x, y, edge < 2 ? shape.depth / 2 : -shape.depth / 2], o)
    tmpColor.toArray(f.color, o)
  }
}

// ---------------------------------------------------------------- formas base

const steps = Array.from({ length: STATIONS }, (_, i) => i / (STATIONS - 1))

const rect = (w: number, h: number, depth: number): Shape => ({
  a: steps.map((t) => [(t - 0.5) * w, h / 2]),
  b: steps.map((t) => [(t - 0.5) * w, -h / 2]),
  depth,
})

/** Polígono regular: 6 lados (nodo) o 12 (eje). */
function ngon(sides: 6 | 12, r: number, depth: number): Shape {
  const pt = (ang: number): P2 => [Math.cos(ang) * r, Math.sin(ang) * r]
  const half = (sign: number) =>
    steps.map((t): P2 => {
      const u = t * (sides / 2)
      const k = Math.min(Math.floor(u), sides / 2 - 1)
      const p = pt(Math.PI - (k * 2 * Math.PI) / sides)
      const q = pt(Math.PI - ((k + 1) * 2 * Math.PI) / sides)
      return [p[0] + (q[0] - p[0]) * (u - k), sign * (p[1] + (q[1] - p[1]) * (u - k))]
    })
  return { a: half(1), b: half(-1), depth }
}

/** Sector de engranaje con un diente. `inner` = dentado interior (corona). */
function tooth(z: number, module: number, bore: number, depth: number, inner = false): Shape {
  const pitch = (2 * Math.PI) / z
  const R = (module * z) / 2
  const frac = [-0.5, -0.29, -0.13, 0, 0.13, 0.29, 0.5]
  const high = [0, 0, 1, 1, 1, 0, 0]
  const sign = inner ? -1 : 1
  const at = (r: number, k: number): P2 => [r * Math.cos(k * pitch), r * Math.sin(k * pitch)]
  return {
    a: frac.map((k, i) => at(R + sign * module * (high[i] ? 0.92 : -1.12), k)),
    b: frac.map((k) => at(bore, k)),
    depth,
  }
}

// ---------------------------------------------------------------- gaviota

const SCALE = 150
const ORIGIN: P2 = [720, 660]
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function distToLine(x: number, y: number, line: P2[]) {
  let best = Infinity
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i]
    const dx = line[i + 1][0] - ax
    const dy = line[i + 1][1] - ay
    const t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t))
  }
  return best
}

const NEAR_RIDGE: P2[] = [[275, 448], [430, 516], [500, 549], [622, 605], [742, 743], [877, 746]]
const FAR_RIDGE: P2[] = [[513, 227], [610, 336], [692, 433], [731, 520], [780, 595], [850, 660], [930, 720]]
const BODY_AXIS: P2[] = [[470, 985], [700, 885], [880, 800], [1000, 820], [1117, 885]]

/** Avance 0..1 desde el hombro hasta la punta del ala. */
function wingReach(x: number, y: number, group: string) {
  if (group === 'near') return clamp01(((x - 700) * -425 + (y - 690) * -242) / 489 ** 2)
  if (group === 'far') return clamp01(((x - 800) * -287 + (y - 640) * -413) / 503 ** 2)
  return 0
}

/** Profundidad de cada vértice del logo. Solo depende de (x, y): las uniones cierran. */
function gullDepth(x: number, y: number, group: string) {
  const reach = wingReach(x, y, group)
  switch (group) {
    case 'near': return 0.42 + 1.8 * reach ** 1.2 + 0.3 * clamp01(1 - distToLine(x, y, NEAR_RIDGE) / 90)
    case 'far': return -0.3 - 1.7 * reach ** 1.2 + 0.28 * clamp01(1 - distToLine(x, y, FAR_RIDGE) / 90)
    case 'wave': return 0.15 + 0.7 * Math.sin((clamp01((x - 420) / 624)) * Math.PI)
    case 'spark': return 1.1
    default: {
      const bulge = 0.45 * (1 - clamp01(distToLine(x, y, BODY_AXIS) / 95) ** 2)
      return bulge + (group === 'eye' ? 0.16 : group === 'beak' ? -0.03 : 0)
    }
  }
}

/**
 * Aplana cada faceta del logo hacia su plano medio (mínimos cuadrados), para que
 * reciba la luz como una sola cara, igual que en el símbolo original.
 */
const facetOf = (id: string) => id.slice(0, id.lastIndexOf('-'))
const FLATTEN = 0.88
const planes = new Map<string, (x: number, y: number) => number>()
for (const name of new Set(pieces.map((p) => facetOf(p.id)))) {
  const pts = pieces.filter((p) => facetOf(p.id) === name).flatMap((p) =>
    p.s.flatMap((s) => [[s[0], s[1]], [s[2], s[3]]].map(([x, y]) => [x, y, gullDepth(x, y, p.group)])))
  const n = pts.length
  const [mx, my, mz] = [0, 1, 2].map((k) => pts.reduce((a, p) => a + p[k], 0) / n)
  let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0
  for (const [x, y, z] of pts) {
    xx += (x - mx) ** 2; yy += (y - my) ** 2; xy += (x - mx) * (y - my)
    xz += (x - mx) * (z - mz); yz += (y - my) * (z - mz)
  }
  const det = xx * yy - xy * xy || 1
  const a = (xz * yy - yz * xy) / det
  const b = (yz * xx - xz * xy) / det
  planes.set(name, (x, y) => mz + a * (x - mx) + b * (y - my))
}
const facetDepth = (x: number, y: number, piece: Piece) =>
  MathUtils.lerp(gullDepth(x, y, piece.group), planes.get(facetOf(piece.id))!(x, y), FLATTEN)

/** Peso del aleteo por vértice. */
export const flapWeight = new Float32Array(COUNT * VERTS)

function buildGull(): Formation {
  const f = blank()
  const p = new Vector3()
  pieces.forEach((piece, i) => {
    const thick = piece.group === 'eye' ? 0.03 : 0.12
    const abs: number[] = []
    for (let v = 0; v < VERTS; v++) {
      const edge = Math.floor(v / STATIONS)
      const st = v % STATIONS
      const col = edge % 2
      const x = piece.s[st][col * 2]
      const y = piece.s[st][col * 2 + 1]
      const z = facetDepth(x, y, piece) - (edge < 2 ? 0 : thick)
      // Se desplaza el vértice a lo largo del rayo de cámara: la profundidad
      // no altera la silueta vista desde el eje.
      const k = (DISTANCE - z) / DISTANCE
      abs.push(((x - ORIGIN[0]) / SCALE) * k, ((ORIGIN[1] - y) / SCALE) * k, z)
      flapWeight[i * VERTS + v] = wingReach(x, y, piece.group) ** 1.5 * (piece.group === 'near' ? 1 : -1)
      tmpColor.set(piece.c[st][col]).toArray(f.color, (i * VERTS + v) * 3)
    }
    p.set(0, 0, 0)
    for (let v = 0; v < VERTS; v++) p.add(new Vector3().fromArray(abs, v * 3))
    p.divideScalar(VERTS).toArray(f.pos, i * 3)
    abs.forEach((n, k) => { f.local[i * VERTS * 3 + k] = n - p.getComponent(k % 3) })
    const white = piece.group === 'body'
    f.mat.set(white ? [0.6, 0, 0.5] : piece.group === 'eye' ? [0.2, 0.2, 0.3] : [0.3, 0.35, 0.72], i * 3)
  })
  return f
}

export const gull = buildGull()

// ---------------------------------------------------------------- utilidades

/** Generador determinista: la composición es idéntica en cada visita. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

const byGroup = (...groups: string[]) =>
  groups.flatMap((g) => pieces.flatMap((p, i) => (p.group === g ? [i] : [])))

const derive = (from: Formation): Formation => ({
  pos: from.pos.slice(), quat: from.quat.slice(), local: from.local.slice(),
  color: from.color.slice(), mat: from.mat.slice(), tag: from.tag.slice(),
})

// ---------------------------------------------------------------- fragmentos

/** `hole` reserva un hueco central (0..1) para que el texto respire. */
function buildScatter(seed: number, spread: [number, number, number], hole = 0.3): Formation {
  const f = derive(gull)
  const r = rng(seed)
  const q = new Quaternion()
  const axis = new Vector3()
  for (let i = 0; i < COUNT; i++) {
    const ang = i * 2.39996 // ángulo áureo: reparto uniforme sin grumos
    const rad = hole + (1 - hole) * Math.sqrt((i + 0.5) / COUNT)
    f.pos.set([Math.cos(ang) * rad * spread[0], Math.sin(ang) * rad * spread[1], (r() - 0.5) * 2 * spread[2]], i * 3)
    axis.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize()
    q.setFromAxisAngle(axis, 0.6 + r() * 2.2)
    f.quat.set([q.x, q.y, q.z, q.w], i * 4)
  }
  return f
}

// ---------------------------------------------------------------- software: tres capas

function buildSoftware(): Formation {
  const f = blank()
  const W = 52
  const H = 36
  const place = (i: number, [x, y, w, h]: number[], z: number, depth: number, look: Look, tag: number) =>
    put(f, i, rect((w - 0.7) / 10, (h - 0.7) / 10, depth), [(x + w / 2 - W / 2) / 10, (y + h / 2 - H / 2) / 10, z], look, tag)

  // Interfaz: 24 piezas del cuerpo blanco → una pantalla de gestión.
  const ui: number[][] = [[0, 32, 52, 4]]
  for (let k = 0; k < 5; k++) ui.push([0, 27 - k * 5, 9, 5])
  for (let k = 0; k < 3; k++) ui.push([10 + k * 10, 25, 10, 7])
  const bars = [6, 9, 7, 11, 10, 13, 12, 15]
  bars.forEach((h, k) => ui.push([10 + k * 3.75, 9, 3.75, h]))
  for (let k = 0; k < 5; k++) ui.push([41, 27.4 - k * 4.6, 11, 4.6])
  ui.push([10, 0, 15, 8], [25, 0, 27, 8])
  byGroup('body').forEach((i, k) => {
    const hot = k === 0 || k === 16
    place(i, ui[k], 1.7, 0.1, { color: hot ? BRAND.flame : k >= 1 && k < 6 ? '#b9b4b5' : BRAND.white, rough: 0.6, metal: 0, glow: hot ? 0.6 : 0.12 }, 0)
  })

  // Lógica: módulos de distinto ancho.
  const widths = [[14, 8, 12, 8, 10], [8, 16, 8, 12, 8], [12, 8, 8, 16, 8], [8, 10, 18, 8, 8], [16, 8, 8, 8, 12]]
  byGroup('near', 'beak', 'spark', 'eye').forEach((i, k) => {
    const row = Math.floor(k / 5)
    const x = widths[row].slice(0, k % 5).reduce((a, b) => a + b, 0)
    place(i, [x, row * 7.2, widths[row][k % 5], 7.2], 0, 0.22, { color: (k * 7) % 5 === 0 ? BRAND.flame : BRAND.scarlet, rough: 0.32, metal: 0.3, glow: 0.42 }, 1)
  })

  // Datos: bloques regulares.
  byGroup('far', 'wave').forEach((i, k) => {
    place(i, [(k % 6) * (W / 6), Math.floor(k / 6) * 9, W / 6, 9], -1.8, 0.5, { color: BRAND.crimson, rough: 0.4, metal: 0.45, glow: 0.3 }, 2)
  })
  return f
}

// ---------------------------------------------------------------- CRM: red de relaciones

function buildCrm(): Formation {
  const f = blank()
  const order = byGroup('body', 'beak', 'spark', 'near', 'far', 'wave', 'eye')
  let n = 0
  const next = () => order[n++]
  const xAxis = new Vector3(1, 0, 0)

  const hub = new Vector3(0, 0, 0.3)
  const centers = [[-2.15, 1.2, 0.5], [2.15, 1.35, -0.7], [-2, -1.4, -0.8], [2.2, -1.25, 0.7]].map((c) => new Vector3(...c))
  const links: [Vector3, Vector3, number, number][] = []

  put(f, next(), ngon(6, 0.62, 0.42), hub.toArray(), { color: BRAND.flame, rough: 0.25, metal: 0.3, glow: 0.6 })
  centers.forEach((c, k) => {
    put(f, next(), ngon(6, 0.36, 0.3), c.toArray(), { color: BRAND.scarlet, rough: 0.3, metal: 0.3, glow: 0.5 }, k)
    links.push([hub, c, 0.05, k])
  })
  // Cada área tiene su propio tipo de registro.
  const leaf = [ngon(6, 0.15, 0.12), rect(0.24, 0.24, 0.24), rect(0.4, 0.2, 0.05), ngon(12, 0.13, 0.08)]
  centers.forEach((c, k) => {
    for (let j = 0; j < 8; j++) {
      const ang = (j / 8) * Math.PI * 2 + 0.35 * k + 0.2
      const rad = j % 2 ? 0.82 : 1.12
      const p = new Vector3(c.x + Math.cos(ang) * rad * 1.08, c.y + Math.sin(ang) * rad * 0.86, c.z + (j % 3 - 1) * 0.35)
      put(f, next(), leaf[k], p.toArray(), { color: BRAND.white, rough: 0.6, metal: 0, glow: 0.14 }, k)
      links.push([c, p, 0.018, k])
    }
  })
  for (const [a, b, w, k] of links) {
    const dir = b.clone().sub(a)
    const q = new Quaternion().setFromUnitVectors(xAxis, dir.clone().normalize())
    put(f, next(), rect(dir.length(), w, w), a.clone().add(b).multiplyScalar(0.5).toArray(), { color: BRAND.crimson, rough: 0.4, metal: 0.3, glow: 0.8 }, k, q)
  }
  return f
}

// ---------------------------------------------------------------- reductor planetario

/** Dientes: solar 12, satélites 9, corona 30 → 12 + 2·9 = 30 y (12+30)/3 es entero. */
const Z = { sun: 12, planet: 9, ring: 30 }
const MODULE = 0.172
const TAU = Math.PI * 2
const ORBIT = (MODULE * (Z.sun + Z.planet)) / 2
export const GEAR_RATIO = 1 + Z.ring / Z.sun

interface GearSlot { kind: 'sun' | 'planet' | 'ring' | 'shaft'; planet: number; tooth: number }
const gearSlots: GearSlot[] = new Array(COUNT)

function buildGearbox(): Formation {
  const f = blank()
  const order = byGroup('body', 'beak', 'near', 'spark', 'far', 'wave', 'eye')
  let n = 0
  const add = (slot: GearSlot, shape: Shape, look: Look, tag: number) => {
    const i = order[n++]
    gearSlots[i] = slot
    put(f, i, shape, [0, 0, 0], look, tag)
  }
  for (let p = 0; p < 3; p++)
    for (let t = 0; t < Z.planet; t++)
      add({ kind: 'planet', planet: p, tooth: t }, tooth(Z.planet, MODULE, 0.3, 0.6), { color: BRAND.white, rough: 0.4, metal: 0.1, glow: 0.12 }, 1)
  for (let t = 0; t < Z.sun; t++)
    add({ kind: 'sun', planet: 0, tooth: t }, tooth(Z.sun, MODULE, 0.32, 1), { color: BRAND.flame, rough: 0.28, metal: 0.4, glow: 0.45 }, 0)
  for (let t = 0; t < Z.ring; t++)
    add({ kind: 'ring', planet: 0, tooth: t }, tooth(Z.ring, MODULE, 3.12, 0.85, true), { color: t % 5 ? BRAND.crimson : BRAND.scarlet, rough: 0.34, metal: 0.55, glow: 0.3 }, 2)
  add({ kind: 'shaft', planet: -1, tooth: 0 }, ngon(12, 0.3, 3.4), { color: '#d8d2d2', rough: 0.22, metal: 0.85, glow: 0.12 }, 0)
  for (let p = 0; p < 3; p++)
    add({ kind: 'shaft', planet: p, tooth: 0 }, ngon(12, 0.27, 1.3), { color: '#8d8788', rough: 0.25, metal: 0.85, glow: 0.12 }, 1)
  poseGearbox(f, 0)
  return f
}

const wrap = (a: number, period: number) => a - period * Math.round(a / period)

/**
 * Coloca el tren de engranajes para un giro dado del portasatélites.
 * El giro de cada rueda se deduce del engrane, no se anima por separado; se
 * reduce al periodo de simetría para que entrar y salir de la formación sea limpio.
 */
export function poseGearbox(f: Formation, carrier: number) {
  const base = wrap(carrier, TAU / 3)
  const planetSpin = (phi: number) => phi * (1 - Z.ring / Z.planet) - Math.PI / Z.planet
  const sunSpin = wrap(base + ((base + Math.PI - planetSpin(base)) * Z.planet - Math.PI) / Z.sun, TAU / Z.sun)
  for (let i = 0; i < COUNT; i++) {
    const s = gearSlots[i]
    let x = 0
    let y = 0
    let a = 0
    let z = 0
    if (s.kind === 'planet' || (s.kind === 'shaft' && s.planet >= 0)) {
      const phi = base + (s.planet * TAU) / 3
      x = Math.cos(phi) * ORBIT
      y = Math.sin(phi) * ORBIT
      a = s.kind === 'planet' ? wrap(planetSpin(phi), TAU / Z.planet) + (s.tooth * TAU) / Z.planet : 0
      if (s.kind === 'shaft') z = -0.2
    } else if (s.kind === 'sun') {
      a = sunSpin + (s.tooth * TAU) / Z.sun
    } else if (s.kind === 'ring') {
      a = (s.tooth * TAU) / Z.ring
    } else {
      z = 0.9
    }
    f.pos[i * 3] = x
    f.pos[i * 3 + 1] = y
    f.pos[i * 3 + 2] = z
    f.quat[i * 4 + 2] = Math.sin(a / 2)
    f.quat[i * 4 + 3] = Math.cos(a / 2)
  }
}

// ---------------------------------------------------------------- proceso

/** Plano de despiece: todas las piezas tumbadas y ordenadas como en una plancha de corte. */
function buildSheet(): Formation {
  const f = derive(gull)
  const k = 0.86
  const gap = 0.12
  const width = 8.6
  const box = pieces.map((p, i) => {
    const xs = p.s.flatMap((s) => [s[0], s[2]])
    const ys = p.s.flatMap((s) => [s[1], s[3]])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    return { i, p, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: ((x1 - x0) / SCALE) * k, h: ((y1 - y0) / SCALE) * k }
  }).sort((a, b) => b.h - a.h)

  const rows: { items: typeof box; w: number; h: number }[] = []
  for (const b of box) {
    let row = rows[rows.length - 1]
    if (!row || row.w + b.w > width) rows.push((row = { items: [], w: 0, h: b.h }))
    row.items.push(b)
    row.w += b.w + gap
  }
  const total = rows.reduce((s, r) => s + r.h + gap, 0)
  let y = total / 2
  for (const row of rows) {
    // Justifica la fila para que la plancha tenga un borde limpio.
    const extra = row.items.length > 1 ? Math.min(0.35, (width - row.w + gap) / (row.items.length - 1)) : 0
    let x = -width / 2
    for (const b of row.items) {
      f.pos.set([x + b.w / 2, y - row.h / 2, 0], b.i * 3)
      x += b.w + gap + extra
      const look = tmpColor.set(b.p.group === 'body' ? '#ffffff' : '#a9a4a5')
      for (let v = 0; v < VERTS; v++) {
        const edge = Math.floor(v / STATIONS)
        const s = b.p.s[v % STATIONS]
        const o = (b.i * VERTS + v) * 3
        f.local.set([((s[(edge % 2) * 2] - b.cx) / SCALE) * k, ((b.cy - s[(edge % 2) * 2 + 1]) / SCALE) * k, edge < 2 ? 0.03 : -0.03], o)
        look.toArray(f.color, o)
      }
      f.mat.set([0.6, 0, 0.4], b.i * 3)
    }
    y -= row.h + gap
  }
  return f
}

function buildExploded(): Formation {
  const f = derive(gull)
  for (let i = 0; i < COUNT; i++) {
    f.pos[i * 3] *= 1.3
    f.pos[i * 3 + 1] *= 1.3
    f.pos[i * 3 + 2] = f.pos[i * 3 + 2] * 1.5 + ((i % 3) - 1) * 0.4
  }
  return f
}

export const scatterIntro = buildScatter(11, [7.5, 4.6, 5])
const statement = buildScatter(29, [7.4, 4.5, 1.6], 0.74)
const discovery = buildScatter(53, [4.6, 2.5, 3])
const software = buildSoftware()
const crm = buildCrm()
export const gearbox = buildGearbox()
const sheet = buildSheet()
const exploded = buildExploded()

// ---------------------------------------------------------------- secuencia y cámara

interface Region { x: number; y: number; w: number; h: number }
export interface Key {
  form: Formation
  /** Órbita de cámara en grados. */
  yaw: number
  pitch: number
  /** Tamaño aproximado de la formación en unidades de escena. */
  size: [number, number]
  /** Zona de pantalla que ocupa: centro (-1..1) y fracción de ancho/alto. */
  wide: Region
  tall: Region
}

const TOP: Region = { x: 0, y: 0.4, w: 0.94, h: 0.5 }

/** El índice coincide con el atributo data-key de cada sección. */
export const KEYS: Key[] = [
  { form: gull, yaw: 0, pitch: 0, size: [6, 5.85], wide: { x: 0.36, y: -0.01, w: 0.66, h: 0.86 }, tall: { x: 0, y: 0.44, w: 0.9, h: 0.4 } },
  { form: statement, yaw: 8, pitch: 3, size: [12, 7], wide: { x: 0, y: 0, w: 0.95, h: 1.6 }, tall: { x: 0, y: 0, w: 1.9, h: 1 } },
  { form: software, yaw: -38, pitch: 32, size: [6.6, 5.7], wide: { x: 0.4, y: 0, w: 0.56, h: 0.86 }, tall: TOP },
  { form: crm, yaw: 20, pitch: 10, size: [7, 5.2], wide: { x: -0.47, y: 0.02, w: 0.5, h: 0.86 }, tall: TOP },
  { form: gearbox, yaw: -34, pitch: 17, size: [6.6, 6.5], wide: { x: 0.4, y: 0, w: 0.58, h: 0.9 }, tall: TOP },
  { form: discovery, yaw: -18, pitch: 8, size: [10, 6], wide: { x: 0, y: 0.26, w: 0.95, h: 0.8 }, tall: { ...TOP, w: 1.2 } },
  { form: sheet, yaw: 0, pitch: 0, size: [8.8, 5.6], wide: { x: 0, y: 0.26, w: 0.86, h: 0.6 }, tall: { ...TOP, y: 0.36 } },
  { form: exploded, yaw: 17, pitch: 6, size: [7.8, 7.6], wide: { x: 0, y: 0.24, w: 0.8, h: 0.68 }, tall: TOP },
  { form: gull, yaw: 0, pitch: 0, size: [6, 5.85], wide: { x: 0, y: 0.26, w: 0.8, h: 0.66 }, tall: TOP },
  { form: gull, yaw: 15, pitch: -7, size: [6, 5.85], wide: { x: 0.46, y: 0.17, w: 0.54, h: 0.72 }, tall: { x: 0, y: 0.45, w: 0.88, h: 0.38 } },
]

// ---------------------------------------------------------------- índices de la malla

export function buildIndex() {
  const out: number[] = []
  const quad = (a: number, b: number, c: number, d: number) => out.push(a, b, c, a, c, d)
  for (let i = 0; i < COUNT; i++) {
    const o = i * VERTS
    for (let s = 0; s < STATIONS - 1; s++) {
      quad(o + s, o + 7 + s, o + 8 + s, o + s + 1) // frente
      quad(o + 14 + s, o + 15 + s, o + 22 + s, o + 21 + s) // dorso
      quad(o + s, o + s + 1, o + 15 + s, o + 14 + s) // canto A
      quad(o + 7 + s, o + 21 + s, o + 22 + s, o + 8 + s) // canto B
    }
    quad(o, o + 14, o + 21, o + 7) // extremos
    quad(o + 6, o + 13, o + 27, o + 20)
  }
  return out
}
