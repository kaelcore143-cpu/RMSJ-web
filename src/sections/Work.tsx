import { MotorDemo } from '../components/MotorDemo'
import { PipelineDemo } from '../components/PipelineDemo'
import { canDrag } from '../lib/env'

export function Work() {
  return (
    <section className="work" id="proyectos">
      <header className="work-head">
        <h2 data-reveal>Pruébalo antes de imaginarlo.</h2>
        <p>
          Dos demostraciones que funcionan en esta página. No son proyectos de clientes y sus datos son
          de ejemplo: muestran el tipo de sistema que construimos.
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

      <article className="demo demo-motor">
        <div className="demo-copy">
          <h3>Integración y automatización</h3>
          <p>Mecanismos, electrónica y lógica de control que trabajan juntos para resolver una necesidad específica.</p>
          <p className="hint">Arranca el motor, cambia la consigna y aplica carga: el control corrige la velocidad.</p>
        </div>
        <MotorDemo />
      </article>
    </section>
  )
}
