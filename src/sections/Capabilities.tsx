import { useState } from 'react'
import { CAPABILITIES, type Capability } from '../data/site'
import { setTag } from '../scene/director'

function Parts({ parts }: { parts: Capability['parts'] }) {
  // La selección por toque/clic se mantiene; el cursor la previsualiza.
  const [pinned, setPinned] = useState<number | null>(null)
  return (
    <ul className="parts" onPointerLeave={() => setTag(pinned)}>
      {parts.map((p, i) => (
        <li key={p.label} data-rise>
          <button
            type="button"
            aria-pressed={pinned === i}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setTag(i)}
            onClick={() => {
              const next = pinned === i ? null : i
              setPinned(next)
              setTag(next)
            }}
            onBlur={() => { setPinned(null); setTag(null) }}
          >
            <span>{p.label}</span>
            <small>{p.note}</small>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Capabilities() {
  return (
    <section id="servicios" aria-label="Servicios" data-scene>
      {CAPABILITIES.map((c) => (
        <article className={`cap cap-${c.side}`} key={c.key} data-key={c.key}>
          <div className="cap-view">
            <div className="cap-text">
              <h2 data-reveal>{c.title}</h2>
              <p data-rise>{c.text}</p>
              <Parts parts={c.parts} />
            </div>
          </div>
        </article>
      ))}
    </section>
  )
}
