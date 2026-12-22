import { Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createMotor, stepMotor } from '../lib/motor'

const SPAN = 9 // segundos visibles
const TOP = 1900
const TEETH = 18

const gearPath = (() => {
  const pts: string[] = []
  for (let i = 0; i < TEETH; i++)
    for (const [k, r] of [[-0.29, 78], [-0.13, 96], [0.13, 96], [0.29, 78]]) {
      const a = ((i + k) / TEETH) * Math.PI * 2
      pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`)
    }
  return `M${pts.join('L')}ZM22,0A22,22 0 1,0 -22,0A22,22 0 1,0 22,0Z`
})()

export function MotorDemo() {
  const [on, setOn] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [setpoint, setSetpoint] = useState(1200)
  const live = useRef({ on, loaded, setpoint })
  live.current = { on, loaded, setpoint }

  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const gear = useRef<SVGGElement>(null)
  const rpmOut = useRef<HTMLElement>(null)
  const driveOut = useRef<HTMLElement>(null)

  useEffect(() => {
    const cv = canvas.current!
    const g = cv.getContext('2d')!
    const motor = createMotor()
    const trace: { t: number; rpm: number; sp: number; load: boolean }[] = []
    let raf = 0
    let last = 0
    let t = 0
    let angle = 0
    let tick = 0

    const draw = () => {
      const w = cv.clientWidth
      const h = cv.clientHeight
      const d = Math.min(2, window.devicePixelRatio)
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d) }
      g.setTransform(d, 0, 0, d, 0, 0)
      g.clearRect(0, 0, w, h)
      const X = (v: number) => w - ((t - v) / SPAN) * w
      const Y = (v: number) => h - 6 - (v / TOP) * (h - 12)
      g.font = '500 12px "Outfit Variable", sans-serif'
      g.lineWidth = 1
      for (const v of [0, 500, 1000, 1500]) {
        g.strokeStyle = 'rgba(255,255,255,.16)'
        g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(w, Y(v)); g.stroke()
        g.fillStyle = 'rgba(255,255,255,.62)'
        if (v) g.fillText(String(v), 2, Y(v) - 5)
      }
      // Tramos con carga aplicada
      g.fillStyle = 'rgba(230,32,0,.26)'
      for (let i = 1; i < trace.length; i++) if (trace[i].load) g.fillRect(X(trace[i - 1].t), 0, X(trace[i].t) - X(trace[i - 1].t) + 0.5, h)
      const line = (pick: (p: (typeof trace)[0]) => number, color: string, width: number, dash: number[]) => {
        g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash)
        g.beginPath()
        trace.forEach((p, i) => (i ? g.lineTo(X(p.t), Y(pick(p))) : g.moveTo(X(p.t), Y(pick(p)))))
        g.stroke(); g.setLineDash([])
      }
      line((p) => p.sp, '#ffffff', 1.5, [6, 5])
      line((p) => p.rpm, '#ff4500', 3, [])
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      const c = live.current
      const idle = !c.on && motor.rpm < 1
      if (!idle) {
        t += dt
        for (let k = 0; k < 4; k++) stepMotor(motor, c.setpoint, c.loaded, c.on, dt / 4)
        trace.push({ t, rpm: motor.rpm, sp: c.on ? c.setpoint : 0, load: c.loaded })
        while (trace.length && trace[0].t < t - SPAN) trace.shift()
        // Giro mostrado a 1/20 de la velocidad para que se distingan los dientes.
        angle = (angle + (motor.rpm / 60 / 20) * 360 * dt) % 360
        gear.current?.setAttribute('transform', `rotate(${angle.toFixed(2)})`)
        if (tick++ % 6 === 0) {
          rpmOut.current!.textContent = String(Math.round(motor.rpm))
          driveOut.current!.textContent = `${Math.round(motor.drive * 100)} %`
        }
        draw()
      } else if (rpmOut.current!.textContent !== '0') {
        rpmOut.current!.textContent = '0'
        driveOut.current!.textContent = '0 %'
      }
      raf = requestAnimationFrame(loop)
    }

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) { last = performance.now(); draw(); raf = requestAnimationFrame(loop) }
    })
    io.observe(wrap.current!)
    const ro = new ResizeObserver(draw)
    ro.observe(cv)
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect() }
  }, [])

  return (
    <div className="motor" ref={wrap} role="group" aria-label="Simulación de control de velocidad de un motor">
      <div className="motor-gear">
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          <g ref={gear}><path d={gearPath} fillRule="evenodd" /><path className="motor-key" d="M22,-6h12v12h-12z" /></g>
        </svg>
        <dl>
          <div><dt>Velocidad</dt><dd><b ref={rpmOut}>0</b> rpm</dd></div>
          <div><dt>Salida del control</dt><dd><b ref={driveOut}>0 %</b></dd></div>
        </dl>
      </div>
      <div className="motor-plot">
        <canvas ref={canvas} role="img" aria-label="Gráfica de velocidad frente a consigna en los últimos nueve segundos" />
        <p className="motor-legend"><span className="k-rpm">Velocidad</span><span className="k-sp">Consigna</span><span className="k-load">Con carga</span></p>
      </div>
      <div className="motor-ctl">
        <button type="button" className="motor-run" data-on={on || undefined} onClick={() => setOn(!on)}>
          {on ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
          {on ? 'Detener' : 'Arrancar'}
        </button>
        <label className="motor-range">
          <span>Consigna <b>{setpoint} rpm</b></span>
          <input type="range" min={300} max={1600} step={50} value={setpoint} onChange={(e) => setSetpoint(Number(e.target.value))} />
        </label>
        <button type="button" className="motor-load" aria-pressed={loaded} onClick={() => setLoaded(!loaded)}>
          {loaded ? 'Quitar carga' : 'Aplicar carga'}
        </button>
      </div>
    </div>
  )
}
