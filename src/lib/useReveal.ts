import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

/**
 * Textos y bloques [data-rise]: suben y aparecen de forma gradual, en cascada.
 * Titulares [data-reveal]: las líneas entran desde facetas recortadas en diagonal,
 * el mismo ángulo que el ala del logotipo.
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]', scope.current).forEach((el) => {
        SplitText.create(el, {
          type: 'lines',
          autoSplit: true,
          onSplit: (split) =>
            gsap.from(split.lines, {
              clipPath: 'polygon(0% -10%, 0% -10%, -30% 120%, -30% 120%)',
              x: -40,
              duration: 1.1,
              stagger: 0.09,
              ease: 'expo.out',
              clearProps: 'clipPath,transform',
              scrollTrigger: { trigger: el, start: 'top 85%', once: true },
            }),
        })
      })

      const rise = gsap.utils.toArray<HTMLElement>('[data-rise]', scope.current)
      gsap.set(rise, { autoAlpha: 0, y: 36 })
      ScrollTrigger.batch(rise, {
        start: 'top 92%',
        once: true,
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }),
      })

      // El logotipo se descubre en diagonal, siguiendo el ala, y queda flotando.
      const logo = '.studio-logo img'
      gsap.timeline({ scrollTrigger: { trigger: '.studio-logo', start: 'top 65%', once: true } })
        .fromTo(logo,
          { clipPath: 'polygon(0% 0%, 0% 0%, -60% 100%, -60% 100%)', scale: 0.86 },
          { clipPath: 'polygon(0% 0%, 160% 0%, 100% 100%, -60% 100%)', scale: 1, duration: 2, ease: 'power3.inOut' })
        .to(logo, { y: -16, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    })
  }, { scope })
}
