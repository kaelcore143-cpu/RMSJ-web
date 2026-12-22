/** Textos y datos del sitio. Edita aquí el contenido sin tocar los componentes. */

/** PENDIENTE: el correo venía como provisional en el sitio anterior. Confírmalo antes de publicar. */
export const EMAIL = 'hola@rmsj.studio'
export const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent('Proyecto con RMSJ Studio')}`

export const NAV = [
  { href: '#servicios', label: 'Servicios' },
  { href: '#proyectos', label: 'Proyectos' },
  { href: '#proceso', label: 'Proceso' },
  { href: '#estudio', label: 'Estudio' },
]

export interface Capability {
  /** Índice de la formación 3D (ver KEYS en scene/formations.ts). */
  key: number
  title: string
  text: string
  side: 'left' | 'right'
  /** Cada parte resalta su grupo de piezas en la escena. */
  parts: { label: string; note: string }[]
}

export const CAPABILITIES: Capability[] = [
  {
    key: 2,
    title: 'Desarrollo de software',
    text: 'Aplicaciones web, herramientas internas e integraciones construidas alrededor de las necesidades de cada operación.',
    side: 'left',
    parts: [
      { label: 'Interfaz', note: 'Lo que tu equipo ve y usa' },
      { label: 'Lógica', note: 'Las reglas de tu operación' },
      { label: 'Datos', note: 'Una sola fuente de información' },
    ],
  },
  {
    key: 3,
    title: 'CRM y gestión operativa',
    text: 'Sistemas para organizar clientes, inventario, tareas y flujos de trabajo. Menos fricción, más visibilidad.',
    side: 'right',
    parts: [
      { label: 'Clientes', note: 'Contactos e historial' },
      { label: 'Inventario', note: 'Existencias y movimientos' },
      { label: 'Tareas', note: 'Responsables y fechas' },
      { label: 'Flujos', note: 'El paso de una etapa a otra' },
    ],
  },
]

export const PROCESS = [
  { key: 4, title: 'Entender', text: 'Analizamos el contexto, los objetivos y las limitaciones del proyecto.' },
  { key: 5, title: 'Diseñar', text: 'Definimos la arquitectura, los componentes y el camino técnico.' },
  { key: 6, title: 'Desarrollar', text: 'Construimos por etapas, priorizando claridad, calidad y funcionalidad.' },
  { key: 7, title: 'Desplegar', text: 'Probamos, ajustamos y dejamos una solución preparada para evolucionar.' },
]

export const VALUES = [
  { title: 'Precisión', text: 'Cada decisión tiene una razón.' },
  { title: 'Integración', text: 'Herramientas que trabajan juntas.' },
  { title: 'Funcionalidad', text: 'Diseño al servicio del uso.' },
  { title: 'Evolución', text: 'Sistemas listos para crecer.' },
]
