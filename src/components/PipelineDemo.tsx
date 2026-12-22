import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useRef, useState } from 'react'
import { canDrag } from '../lib/env'

const STAGES = ['Nuevo', 'Contactado', 'Propuesta', 'Cerrado']

interface Item { id: string; kind: string; stage: number }
const INITIAL: Item[] = [
  { id: 'Registro 01', kind: 'Consulta', stage: 0 },
  { id: 'Registro 02', kind: 'Mantenimiento', stage: 0 },
  { id: 'Registro 03', kind: 'Cotización', stage: 0 },
  { id: 'Registro 04', kind: 'Integración', stage: 1 },
  { id: 'Registro 05', kind: 'Consulta', stage: 1 },
  { id: 'Registro 06', kind: 'Cotización', stage: 2 },
]

export function PipelineDemo() {
  const [items, setItems] = useState(INITIAL)
  const [log, setLog] = useState('Seis registros de ejemplo cargados.')
  const [over, setOver] = useState<number | null>(null)
  const cols = useRef<(HTMLDivElement | null)[]>([])
  const dragged = useRef(false)
  const reduced = useReducedMotion()

  const move = (id: string, stage: number) => {
    const item = items.find((i) => i.id === id)
    if (!item || item.stage === stage) return
    setItems((all) => [...all.filter((i) => i.id !== id), { ...item, stage }])
    setLog(`${id} pasó de ${STAGES[item.stage]} a ${STAGES[stage]}.`)
  }

  const stageAtPoint = (x: number, y: number) => {
    const i = cols.current.findIndex((c) => {
      const r = c?.getBoundingClientRect()
      return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    })
    return i < 0 ? null : i
  }

  return (
    <div className="pipe" role="group" aria-label="Demostración de embudo de gestión">
      <LayoutGroup>
        <div className="pipe-cols">
          {STAGES.map((name, s) => {
            const here = items.filter((i) => i.stage === s)
            return (
              <div className="pipe-col" data-rise key={name} data-over={over === s || undefined} ref={(el) => { cols.current[s] = el }}>
                <div className="pipe-head"><h4>{name}</h4><span>{here.length}</span></div>
                {here.map((i) => (
                  <motion.button
                    key={i.id}
                    type="button"
                    layoutId={i.id}
                    className="pipe-card"
                    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }}
                    drag={canDrag()}
                    dragSnapToOrigin
                    dragMomentum={false}
                    whileDrag={{ zIndex: 5, rotate: reduced ? 0 : -3, scale: 1.04 }}
                    onPointerDown={() => { dragged.current = false }}
                    onDrag={(e) => {
                      dragged.current = true
                      const p = e as PointerEvent
                      setOver(stageAtPoint(p.clientX, p.clientY))
                    }}
                    onDragEnd={(e) => {
                      const p = e as PointerEvent
                      const to = stageAtPoint(p.clientX, p.clientY)
                      setOver(null)
                      if (to !== null) move(i.id, to)
                    }}
                    onClick={() => { if (!dragged.current) move(i.id, (s + 1) % STAGES.length) }}
                    onKeyDown={() => { dragged.current = false }}
                    aria-label={`${i.id}, ${i.kind}, en ${name}. Mover a ${STAGES[(s + 1) % STAGES.length]}`}
                  >
                    <strong>{i.id}</strong>
                    <span>{i.kind}</span>
                  </motion.button>
                ))}
              </div>
            )
          })}
        </div>
      </LayoutGroup>
      <div className="pipe-foot">
        <p aria-live="polite">{log}</p>
        <button type="button" onClick={() => { setItems(INITIAL); setLog('Datos de ejemplo restablecidos.') }}>Restablecer</button>
      </div>
    </div>
  )
}
