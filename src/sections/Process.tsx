import { PROCESS } from '../data/site'

export function Process() {
  return (
    <section id="proceso" aria-label="Proceso de trabajo" data-scene>
      {PROCESS.map((p, i) => (
        <article className="step" key={p.key} data-key={p.key}>
          <div className="step-view">
            <h2><span className="step-n">{i + 1}</span><span data-reveal>{p.title}</span></h2>
            <p data-rise>{p.text}</p>
          </div>
        </article>
      ))}
    </section>
  )
}
