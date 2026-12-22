# RMSJ Studio — sitio web

React + TypeScript + Vite, con escena 3D en React Three Fiber.

## Ejecutar

```bash
npm install
npm run dev        # desarrollo, http://localhost:5173
npm run build      # comprueba tipos y genera dist/
npm run preview    # sirve dist/ en local
```

### GitHub Pages

`npm run deploy` compila y sube la web a la rama `gh-pages`. En Settings → Pages, la fuente debe ser
esa rama y la carpeta `/ (root)`. La rama `main` contiene el código sin compilar y no se puede publicar tal cual.

### Otro hosting

Sube el contenido de `dist/`. Las rutas son relativas, así que funciona en la
raíz o en una subcarpeta. Hace falta un servidor: `dist/index.html` no funciona abierto con doble clic.

## Antes de publicar

- Confirma el correo en `src/data/site.ts`. `hola@rmsj.studio` ya figuraba como provisional en el sitio anterior.
- Las dos demostraciones de "Proyectos" usan datos de ejemplo y así se indica en la página.
  Sustitúyelas o acompáñalas con proyectos reales cuando los haya.

## La idea

La gaviota son 73 piezas calcadas del logotipo original. Vista desde el eje de la cámara proyecta la
silueta del logo; al moverse el cursor se revela su volumen. Al bajar, esas mismas 73 piezas forman una
arquitectura de software, una red CRM y un reductor planetario (12/9/30 dientes, relación 3,5:1), y el
proceso de trabajo las vuelve a montar como gaviota.

## Estructura

```
assets/                 originales de marca (no se modifican)
public/brand/           recortes generados a partir del logotipo original
scripts/trace-gull.py   calco del logo → src/data/gull.json (requiere Pillow)
src/data/site.ts        textos, correo y navegación
src/scene/
  director.ts           puente DOM ↔ 3D: scroll, resaltado, entrada
  formations.ts         las formaciones y la secuencia de cámara (KEYS)
  Swarm.tsx             una sola malla que interpola entre formaciones
  Stage.tsx             canvas, luces y control de rendimiento
src/sections/           Hero, Capabilities, Work, Process, Studio, Contact
src/components/         cabecera y demostraciones (embudo CRM, control PI de motor)
```

Cada sección con `data-key="n"` retiene la formación `KEYS[n]` mientras ocupa la pantalla.

## Rendimiento y accesibilidad

- Una malla y un draw call para las 73 piezas; el chunk 3D se carga aparte y el texto no lo espera.
- El bucle 3D se detiene cuando ninguna sección con escena está visible, y la resolución baja si caen los fps.
- `prefers-reduced-motion`: sin entrada, sin aleteo ni seguimiento del cursor; las formaciones cambian sin transición.
- Sin WebGL se muestra la gaviota original del archivo de marca.
