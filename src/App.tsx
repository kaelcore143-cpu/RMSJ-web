import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Header } from './components/Header'
import { hasWebGL, prefersReducedMotion } from './lib/env'
import { useReveal } from './lib/useReveal'
import { director, measureHolds } from './scene/director'
import { Capabilities } from './sections/Capabilities'
import { Contact } from './sections/Contact'
import { Hero } from './sections/Hero'
import { Process } from './sections/Process'
import { Studio } from './sections/Studio'
import { Work } from './sections/Work'

const Stage = lazy(() => import('./scene/Stage'))

export function App() {
  const root = useRef<HTMLDivElement>(null)
  const [webgl, setWebgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  director.reduced = prefersReducedMotion()

  useReveal(root)

  // Tramos de scroll de cada formación y pausa del 3D fuera de pantalla.
  useEffect(() => {
    measureHolds()
    const ro = new ResizeObserver(measureHolds)
    ro.observe(document.body)
    window.addEventListener('resize', measureHolds)
    const visible = new Set<Element>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
      }
      setActive(visible.size > 0)
    })
    root.current?.querySelectorAll('[data-scene]').forEach((el) => io.observe(el))
    return () => {
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('resize', measureHolds)
    }
  }, [])

  // Entrada: los fragmentos convergen. Si la persona ya está bajando, se acelera.
  useGSAP(() => {
    if (!ready) return
    if (director.reduced || window.scrollY > window.innerHeight * 0.5) {
      director.intro = 1
      return
    }
    const tween = gsap.fromTo(director, { intro: 0 }, { intro: 1, duration: 3, ease: 'power1.inOut', delay: 0.15 })
    const hurry = () => tween.timeScale(3)
    window.addEventListener('scroll', hurry, { once: true, passive: true })
    return () => window.removeEventListener('scroll', hurry)
  }, [ready])

  return (
    <div ref={root} className={webgl ? 'app' : 'app no-webgl'}>
      <a className="skip" href="#contenido">Saltar al contenido</a>
      {webgl && (
        <div className="stage" aria-hidden="true">
          <Suspense fallback={null}>
            <Stage active={active} onReady={() => setReady(true)} onLost={() => setWebgl(false)} />
          </Suspense>
        </div>
      )}
      <Header />
      <main id="contenido">
        <Hero />
        <Capabilities />
        <Work />
        <Process />
        <Studio />
        <Contact />
      </main>
    </div>
  )
}
