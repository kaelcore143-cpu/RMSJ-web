import { PipelineDemo } from '../components/PipelineDemo'
import { canDrag } from '../lib/env'

export function Work() {
  return (
    <section className="work" id="proyectos">
      <header className="work-head">
        <h2 data-reveal>Pruébalo antes de imaginarlo.</h2>
        <p>
          Una demostración que funciona en esta misma página. No es un proyecto de un cliente y todos sus
          datos son de ejemplo.
        </p>
      </header>

      <article className="demo demo-crm">
        <div className="demo-copy">
          <h3>Plataformas de gestión</h3>
          <p>CRM, paneles administrativos e interfaces para centralizar información y simplificar operaciones.</p>
          <p className="hint">{canDrag() ? 'Arrastra un registro a otra etapa o púlsalo para avanzarlo.' : 'Toca un registro para pasarlo a la etapa siguiente.'}</p>
        </div>
        <PipelineDemo />
      </article>
    </section>
  )
}
