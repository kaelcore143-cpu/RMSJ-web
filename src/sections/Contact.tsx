import { ArrowUpRight } from 'lucide-react'
import { EMAIL, MAILTO, NAV } from '../data/site'
import { setBurst } from '../scene/director'

export function Contact() {
  // Las piezas se separan al acercarse a la llamada y encajan al soltarla.
  const open = () => setBurst(0.4)
  const close = () => setBurst(0)
  return (
    <section className="contact" id="contacto" data-key="9" data-scene>
      <img className="gull-still" src="./brand/gull.webp" alt="" width="900" height="900" loading="lazy" />
      <div className="contact-body">
        <h2 data-reveal>Hagamos que funcione.</h2>
        <p>Cuéntanos qué necesitas construir, integrar o mejorar.</p>
      </div>
      <a className="contact-cta" href={MAILTO} onPointerEnter={open} onPointerLeave={close} onFocus={open} onBlur={close}>
        <span>{EMAIL}</span>
        <ArrowUpRight strokeWidth={1.25} aria-hidden="true" />
      </a>
      <footer className="footer">
        <p>© {new Date().getFullYear()} RMSJ Studio</p>
        <nav aria-label="Pie de página">{NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}</nav>
        <p>Software, ingeniería y automatización</p>
      </footer>
    </section>
  )
}
