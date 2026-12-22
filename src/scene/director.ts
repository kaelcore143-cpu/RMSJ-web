/**
 * Estado compartido entre el DOM y la escena 3D.
 * Es un objeto mutable a propósito: se lee en cada fotograma y no debe
 * provocar renders de React.
 */
export const director = {
  /** Progreso de la animación de entrada: 0 = fragmentos dispersos, 1 = gaviota. */
  intro: 0,
  /** Parte del sistema resaltada desde el texto (null = ninguna). */
  tag: null as number | null,
  /** Separación de las piezas, 0..1 (se usa en la llamada a la acción final). */
  burst: 0,
  reduced: false,
  /** Solicita un fotograma cuando el bucle está en modo "demand". */
  invalidate: () => {},
}

export function setTag(tag: number | null) {
  director.tag = tag
  director.invalidate()
}

export function setBurst(v: number) {
  director.burst = v
  director.invalidate()
}

interface Hold { key: number; start: number; end: number }
let holds: Hold[] = []

/** Lee del DOM en qué tramo de scroll debe mantenerse cada formación. */
export function measureHolds() {
  const vh = window.innerHeight
  holds = [...document.querySelectorAll<HTMLElement>('[data-key]')]
    .map((el) => {
      const top = el.getBoundingClientRect().top + window.scrollY
      return { key: Number(el.dataset.key), start: top, end: Math.max(top, top + el.offsetHeight - vh) }
    })
    .sort((a, b) => a.start - b.start)
  director.invalidate()
}

/** Convierte la posición de scroll en una posición continua entre formaciones. */
export function stageAt(y: number): number {
  if (!holds.length) return 0
  if (y <= holds[0].end) return holds[0].key
  for (let i = 0; i < holds.length; i++) {
    const h = holds[i]
    if (y <= h.end && y >= h.start) return h.key
    const next = holds[i + 1]
    if (next && y > h.end && y < next.start) {
      return h.key + ((y - h.end) / (next.start - h.end)) * (next.key - h.key)
    }
  }
  return holds[holds.length - 1].key
}
