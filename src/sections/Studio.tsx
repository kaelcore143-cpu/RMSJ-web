import { VALUES } from '../data/site'

export function Studio() {
  return (
    <section className="studio" id="estudio">
      <div className="studio-logo">
        <img src="./brand/logo-full.webp" width="940" height="1180" loading="lazy" alt="Logotipo de RMSJ Studio: gaviota geométrica de alas rojas y cuerpo blanco" />
      </div>
      <div className="studio-text">
        <h2 data-reveal>La ingeniería no termina en el código.</h2>
        <div className="studio-cols">
          <p>
            RMSJ Studio trabaja en la intersección entre desarrollo de software e ingeniería aplicada. Nos
            interesa comprender cómo funciona cada problema antes de decidir qué tecnología usar.
          </p>
          <p>
            Construimos con una mentalidad práctica: soluciones claras, interfaces cuidadas y sistemas
            pensados para ser utilizados, no solo para verse bien en una presentación.
          </p>
        </div>
        <dl className="values">
          {VALUES.map((v) => <div key={v.title}><dt>{v.title}</dt><dd>{v.text}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}
