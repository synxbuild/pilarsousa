# Handoff técnico — Pilar Sousa

Estado y pendientes por landing. Cada landing nueva suma su propia sección; no
se borran las anteriores.

---

## Lista de espera VAO

> **Estado: infraestructura lista en local (PROMPT 1). Diseño pendiente (PROMPT 2).**
> Página técnica provisional, `noindex`, sin tracking y sin envío de formularios.

### Datos del proyecto

| Campo | Valor |
| --- | --- |
| Cliente | Pilar Sousa |
| Landing | Lista de espera VAO (VAO = Volver al Origen) |
| Slug técnico | `lista-de-espera-vao` |
| Ruta interna | `/lista-de-espera-vao` |
| URL pública final | **Pendiente.** El plan es servirla en la raíz de `lp.pilarsousa.es` (ver "Lanzamiento") |
| Idioma / mercado | Español (`lang="es"`, `locale: es_ES`), como el resto del sitio. A confirmar en el PROMPT 2 |
| Carpeta local | `D:\Landings - Copy\Pilar Sousa` |
| Repositorio | `https://github.com/synxbuild/pilarsousa` |
| Rama base | `master` (rama por defecto y Production Branch de Vercel) |
| Rama de desarrollo | `lista-de-espera-vao` |
| Vercel | **Bloqueado**: ver "Vercel" |

### Qué es y qué NO es

Es una landing **nueva y separada**. No es:

- `/volver-al-origen`: la lista de espera **publicada**, a la que apunta hoy la
  raíz de `lp.pilarsousa.es` (rewrite en `next.config.ts`);
- `/lista-de-espera`: el **borrador** del rediseño de la 3.ª edición.

No comparte componentes con ninguna de las dos, a propósito (misma regla que
explica el README para las otras dos listas): un componente común filtraría los
retoques de una a la otra.

### Stack verificado

| Pieza | Versión | Nota |
| --- | --- | --- |
| Next.js | 16.2.11 (App Router, Turbopack) | El starter de la agencia usa 16.3.8; ver "Riesgos" |
| React / React DOM | 19.2.4 | |
| TypeScript | ^5 (estricto) | |
| Tailwind CSS | ^4 (`@tailwindcss/postcss`) | Un único `src/app/globals.css` con `@theme` y los ámbitos de cada landing |
| Node / npm (local) | 24.18.0 / 11.16.0 | |

El proyecto **no** sigue la estructura de `landing-starter` (no hay
`npm run new:landing`, `check`, `smoke`, `src/lib/indexing.ts` ni CI). Se
respetó la arquitectura existente del proyecto en lugar de importar la del
starter. El starter no se tocó.

### Archivos de la landing

| Archivo | Rol |
| --- | --- |
| `src/app/lista-de-espera-vao/layout.tsx` | Metadata (`noindex, nofollow`, título provisional) y el `<div class="vao-scope">` |
| `src/app/lista-de-espera-vao/page.tsx` | **Página técnica provisional.** El PROMPT 2 la sustituye entera |
| `src/components/lista-de-espera-vao/config.ts` | `RUTA`, `GRACIAS_PATH`, `LEAD_SOURCE` y el interruptor `ENVIO_REAL_ACTIVO = false` |
| `src/app/globals.css` (bloque final `.vao-scope`) | Tokens neutros provisionales `--vao-*` |

Infraestructura compartida añadida (no es de la landing, pero existe por ella):

| Archivo | Rol |
| --- | --- |
| `src/lib/rutas-sin-tracking.ts` | `RUTAS_SIN_TRACKING`: rutas donde el layout raíz no carga tracking. Hoy: `/lista-de-espera-vao` |
| `src/components/tracking-gate.tsx` | `<TrackingGate>`: componente de cliente que omite sus hijos en esas rutas |
| `src/app/layout.tsx` | GTM (script + noscript), Meta Pixel, Clarity, Vercel Analytics y `SierraTracking` envueltos en `<TrackingGate>`. **Sin otros cambios** |

### Convenciones para el PROMPT 2

Las del proyecto (no las del starter):

- **Secciones** en `src/components/lista-de-espera-vao/sections/`, **piezas** en
  `.../ui/`, **copy y datos** en `.../content.ts`. `page.tsx` solo compone
  secciones. Mismo patrón que `src/components/lista-de-espera/`.
- **Estilos** bajo `.vao-scope` en `globals.css`. Se sustituyen los tokens
  `--vao-*` por la identidad real; ninguna regla fuera del ámbito.
  Tailwind v4 solo genera clases escritas como strings estáticos (nunca
  `bg-${x}`).
- **Fuentes**: se declaran en `src/app/layout.tsx` (allí viven todas las de
  `next/font`) con `preload: false` si solo las usa esta landing. Ya hay
  disponibles: Cinzel, Trajan Pro, Manrope, Cormorant, Montserrat, DM Sans, Jost,
  Zen Dots y otras.
- **Imágenes** en `public/lista-de-espera-vao/`, importadas estáticamente.
- **Favicon**: ningún layout de landing declara `icons` (reemplazaría los de la
  raíz).
- **Formulario**: replicar el patrón de
  `src/components/lista-de-espera/ui/WaitlistForm.tsx` **en su propia carpeta**
  (no importarlo), con `LEAD_SOURCE` y `GRACIAS_PATH` desde `config.ts`, y
  mientras `ENVIO_REAL_ACTIVO` sea `false`, **simular** el envío sin llamar a
  `/api/register` (que reenvía a GoHighLevel y crea leads reales).
- **Gracias**: `src/app/lista-de-espera-vao/gracias/page.tsx`, con `noindex`
  siempre. Hoy no existe (404).

### Comandos

```bash
npm ci               # dependencias desde el lockfile
npm run dev          # http://localhost:3000/lista-de-espera-vao
npm run lint         # = eslint (ver "Validaciones": el proyecto ya trae errores)
npx tsc --noEmit     # no hay script "typecheck"; necesita next-env.d.ts (lo genera dev/build)
npm run build        # build de producción
npx next start       # servir el build
```

No existen `npm run typecheck`, `check`, `smoke` ni generador de landings.

### Validaciones (09/12/2026, rama `lista-de-espera-vao`)

| Validación | Resultado | Observaciones |
| --- | --- | --- |
| `npm ci` | ✅ OK | Lockfile intacto. `npm audit` informa 19 vulnerabilidades (2 críticas) en dependencias existentes; no se tocaron |
| Lint de los archivos nuevos/modificados | ✅ 0 problemas | |
| `npm run lint` completo | ❌ 11 errores, 2 avisos | **Preexistentes**: `master` sin cambios da exactamente lo mismo (13 problemas). Ninguno en archivos de esta landing |
| `npx tsc --noEmit` | ✅ OK | Tras generarse `next-env.d.ts` con el build |
| `npm run build` | ⚠️ Intermitente | Fallo **preexistente** de Turbopack con `next/font/google` (`Can't resolve '@vercel/turbopack-next/internal/font/google/font'`). Reproducido en `master` limpio (1 de 5). Cuando compila, todas las rutas salen estáticas (○), incluida `/lista-de-espera-vao` |
| `/lista-de-espera-vao` | ✅ 200 | `<meta name="robots" content="noindex, nofollow">`, título provisional |
| Tracking en `/lista-de-espera-vao` | ✅ Inactivo | DOM tras ejecutar JS (Edge headless): ningún script de `sgtm.pilarsousa.es`, `connect.facebook.net` ni `clarity.ms`; sin noscript de GTM ni del Pixel |
| Tracking en `/volver-al-origen` | ✅ Sin cambios | Siguen inyectándose GTM, Pixel y Clarity |
| `/`, `/lista-de-espera`, `/volver-al-origen` | ✅ 200 | Títulos y robots igual que antes |
| 360 px | ✅ Sin scroll horizontal | `scrollWidth` 360 = `innerWidth` 360 |
| Sitemap / robots.txt | N/A | El proyecto no tiene ninguno de los dos |

Nota: los IDs de GTM/Pixel/Clarity aparecen como texto dentro del payload RSC de
la página excluida (el layout de servidor se los pasa como hijos a
`<TrackingGate>`), pero no se renderizan ni se ejecutan. Son los mismos IDs
públicos que lleva el HTML de cualquier otra página del sitio.

### Vercel

- CLI 61.1.0, sesión iniciada como `bruurog02-1817` (confirmada por Bruno).
- Equipos visibles: `bruno02-s-projects` (Hobby) y `casc-org` (Pro).
  **Ninguno contiene el proyecto `pilarsousa`.** Desde que el repositorio pasó a
  `synxbuild`, el proyecto de Vercel probablemente vive en otra cuenta.
- La carpeta **no** está vinculada a ningún proyecto (`.vercel` no existe) y no
  se creó ni se desplegó nada.
- Si el proyecto `pilarsousa` está conectado a `synxbuild/pilarsousa`, **subir la
  rama genera un deploy de preview automático** (no toca producción, que sale de
  `master`). Ese preview tendrá `noindex` y no cargará tracking en esta ruta.

### Lanzamiento (cuando la landing esté terminada)

Pasos que **requieren autorización explícita**, todos en el mismo cambio:

1. Quitar `/lista-de-espera-vao` de `RUTAS_SIN_TRACKING` (si no, la landing no
   mide nada; y con un rewrite puesto, el tracking quedaría a medias).
2. Poner `ENVIO_REAL_ACTIVO = true` y probar un registro real.
3. Quitar el `noindex` del layout si la landing tiene que indexarse.
4. En `next.config.ts`, cambiar el destino del rewrite de la raíz para el host
   `lp.pilarsousa.es`: de `/volver-al-origen` a `/lista-de-espera-vao`. Revisar
   también qué hacer con `/lista-de-espera-3.0` y `/lista-de-espera-3`.
5. Fusionar en `master` → deploy a producción.

### Riesgos conocidos

- **Build intermitente** (preexistente). Si falla en Vercel, reintentar el
  deploy. Arreglo de fondo probable: subir Next a 16.3.x (el starter de la
  agencia ya usa 16.3.8 y documenta avisos de seguridad críticos sin parche en la
  línea 16.2). Es un cambio global: fuera del alcance de esta landing.
- **Lint en rojo** (preexistente, 11 errores en otras landings).

### Pendiente

| Tarea | Estado |
| --- | --- |
| Infraestructura local | ✅ Hecho |
| Commit local en `lista-de-espera-vao` | ✅ Hecho |
| Push de la rama a GitHub | ⏳ Pendiente de autorización |
| Acceso al proyecto de Vercel `pilarsousa` | 🚫 Bloqueado: la cuenta actual no lo ve |
| Deploy de preview | 🚫 Bloqueado (depende de lo anterior y del push) |
| URL pública definitiva | ⏳ Pendiente de confirmar |
| Diseño, copy, formulario, gracias (PROMPT 2) | ⏳ Pendiente |
| Lanzamiento en `lp.pilarsousa.es` | ⏳ Pendiente (ver "Lanzamiento") |
