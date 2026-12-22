import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ArrowDown } from 'lucide-react'
import { useRef } from 'react'

const LINES = ['Hacemos', 'que todo', 'encaje.']

export function Hero() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // El titular se ensambla en paralelo con la gaviota.
      gsap.from('.hero-line > span', {
        xPercent: (i) => [-14, 10, -6][i], yPercent: 105, rotate: (i) => [5, -4, 6][i],
        duration: 1.5, stagger: 0.14, ease: 'expo.out', delay: 0.1,
      })
      gsap.from('.hero-foot', { autoAlpha: 0, y: 20, duration: 1, delay: 1, ease: 'power3.out' })
      gsap.to('.hero-title', {
        yPercent: -30, ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    })
  }, { scope: ref })

  return (
    <>
      <section className="hero" id="inicio" ref={ref} data-key="0" data-scene>
        <img className="gull-still" src="./brand/gull.webp" alt="" width="900" height="900" />
        <h1 className="hero-title">
          {LINES.map((l) => <span className="hero-line" key={l}><span>{l} </span></span>)}
        </h1>
        <div className="hero-foot">
          <p>
            Diseñamos y desarrollamos soluciones que conectan software, procesos e ingeniería:
            desde plataformas CRM hasta electromecánica y automatización.
          </p>
          <div className="hero-actions">
            <a className="btn" href="#contacto">Iniciar un proyecto</a>
            <a className="btn-down" href="#servicios"><ArrowDown strokeWidth={1.5} aria-hidden="true" /> Explorar capacidades</a>
          </div>
        </div>
      </section>
      <section className="statement" data-key="1" data-scene>
        <p data-reveal>La gaviota está hecha de 73 piezas. Con las mismas 73 construimos todo lo que sigue.</p>
      </section>
    </>
  )
}
