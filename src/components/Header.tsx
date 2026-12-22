import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { NAV } from '../data/site'

export function Header() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const wide = window.matchMedia('(min-width: 821px)')
    const close = () => setOpen(false)
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    wide.addEventListener('change', close)
    return () => {
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', key)
      wide.removeEventListener('change', close)
    }
  }, [open])

  return (
    <header className="header">
      <a className="brand" href="#inicio" aria-label="RMSJ Studio, inicio" onClick={() => setOpen(false)}>
        <img src="./brand/gull-mark.png" alt="" width="52" height="52" />
        <span>RMSJ</span>
      </a>
      <nav className="nav" aria-label="Principal">
        {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
        <a className="nav-cta" href="#contacto">Hablemos</a>
      </nav>
      <button className="burger" type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
        {open ? <X strokeWidth={1.5} /> : <Menu strokeWidth={1.5} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu"
            className="menu"
            aria-label="Menú móvil"
            initial={{ clipPath: 'polygon(100% 0, 100% 0, 100% 0, 100% 0)' }}
            animate={{ clipPath: 'polygon(-60% 0, 100% 0, 100% 160%, -60% 100%)' }}
            exit={{ clipPath: 'polygon(100% 0, 100% 0, 100% 0, 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.7, 0, 0.2, 1] }}
          >
            {[...NAV, { href: '#contacto', label: 'Hablemos' }].map((n) => (
              <a key={n.href} href={n.href} onClick={() => setOpen(false)}>{n.label}</a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
