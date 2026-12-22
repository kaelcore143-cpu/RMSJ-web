import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

/**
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
    })
  }, { scope })
}
