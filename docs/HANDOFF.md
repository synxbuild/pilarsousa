# Handoff técnico — Pilar Sousa

Estado y pendientes por landing. Cada landing nueva suma su propia sección; no
se borran las anteriores.

---

## Lista de espera VAO

> **Estado: landing implementada y probada en local (PROMPT 2).** Sin publicar:
> rama `lista-de-espera-vao`, `noindex`, sin tracking, y llegadas/registros al
> contador de **prueba** de Supabase (`ENVIO_REAL_ACTIVO = false`).

### Datos del proyecto

| Campo | Valor |
| --- | --- |
| Cliente / marca | Pilar Sousa · Volver al Origen |
| Landing | Lista de espera VAO — un ritual en cinco momentos |
| Ruta interna | `/lista-de-espera-vao` |
| URL pública final | La raíz de `lp.pilarsousa.es` (rewrite ya hecho en esta rama, `next.config.ts`). No llega a producción hasta el merge a `master`, que exige antes el resto del "Lanzamiento" |
| Brief | «Brief landing · Lista de espera VAO (13·03)» (Pilar, 4/12/2026) + PROMPT 2 |
| Repositorio / ramas | `synxbuild/pilarsousa` · base `master` · trabajo en `lista-de-espera-vao` |
| Vercel | Bloqueado: la cuenta `bruurog02-1817` no ve el proyecto `pilarsousa` |

### Decisiones confirmadas

| Tema | Decisión |
| --- | --- |
| Logo | `public/diagnostico/contenido/logo/logo2.png` (marca "Origen" blanca, transparente) |
| Clave | La fecha 13 de marzo escrita de cualquier forma: `1303`, `13-03`, `13 03`, `13·03`, `13/03`, `13.03`, `13:03`, `13,03`, `13-3`, `13/3`, `133`, `13 de marzo`, `13 marzo`, `13 mar`, `marzo 13`… (detalle en `servidor/clave.ts`) |
| Lacre | `XIII` |
| Frase de filtro | Incluida, pequeña, entre el sobre y la invitación |
| Email ya registrado desde otro navegador | No se crea nada ni se muestra número: «Ese email ya está en la lista.» |
| Sonido | Incluido, apagado por defecto, para valorarlo |
| Cuenta atrás | 13/03/**2027**. Hora **pendiente** (provisional 00:00 Madrid). Al llegar a cero: **pendiente** (se queda en 00) |
| Privacidad / consentimiento | Fuera por ahora. **Bloquea el lanzamiento con registros reales** |
| Canal de aviso, exalumnos, "Eres la persona n.º…" | Fuera (pendientes del brief). Solo se muestra `VAO · 0412` |

### El recorrido

| Momento | Qué pasa | Archivo |
| --- | --- | --- |
| 01 Reinicio | Logo (botón del easter egg), consola letra a letra, barra a tirones hasta 87 % | `sections/Reinicio.tsx` |
| 02 Cuenta atrás | `13 · 03` (Cormorant) + contador técnico (JetBrains Mono) | `sections/CuentaAtras.tsx`, `cuentaAtras.ts` |
| 03 Sobre | Hilo con 5 puntadas → clave en el servidor → lacre en 3 trozos, solapa 3D, sube la tarjeta | `sections/Sobre.tsx`, `ui/Hilo.tsx`, `ui/Clave.tsx`, `ui/Lacre.tsx`, `ui/SobreCapas.tsx` |
| 04 Invitación | La invitación (montada oculta en la misma celda que el sobre) releva a la tarjeta del sobre en el mismo cuadro y se despliega como un pergamino hasta el formulario, sin desmontar nada a la vista | `ui/Invitacion.tsx`, `ui/FormularioInvitacion.tsx` |
| 05 Confirmación | El formulario se pliega, aparece el número y la barra pasa a 99 % | `ui/Invitacion.tsx`, `ui/BarraSistema.tsx`, `ui/Hud.tsx` |

Todo el código de la landing está en `src/components/lista-de-espera-vao/`
(rutas relativas de la tabla) y en `src/app/lista-de-espera-vao/` (página,
layout con fuentes y `lista-de-espera-vao.css`). El copy, entero, en
`content.ts` (marcado APROBADO o FUNCIONAL). La configuración (fecha, interruptor
de la lista real, puntadas, toques del logo) en `config.ts`.

Estado del ritual: `ui/EstadoVao.tsx`, un reductor con transiciones explícitas
(`sellado → clave → abriendo → invitacion → registrado`); cada una solo vale
desde su estado de origen.

### Qué se reutilizó de otras landings (copiado y adaptado, nunca importado)

| Efecto | Origen | Aquí |
| --- | --- | --- |
| Lluvia en canvas (20–24 fps, `destination-out`, pausa) | `bootcamp-v2/ui/MatrixRain`, `lista-de-espera/ui/LluviaCodigo` | `ui/LluviaVao.tsx`, con densidad por bordes y la pista dorada |
| Texto que se descifra | `volver-al-origen/ui/DecryptedText` | Consola (`ui/hooks.ts` → `useEscritura`) y número de invitación |
| Cuenta atrás segura para hidratación | `bootcamp-v2/ui/useCountdown` | `cuentaAtras.ts` |
| Hora de Madrid sin desfase fijo | `neurometafisica-v1/horario.ts` | `cuentaAtras.ts` |
| Degradado metálico desplazándose | `bootcamp-v2/ui/GoldText` | `.vao-oro-texto` |
| Lacre con anillos y romanos | `neurometafisica-v1/ui/Sello` | `ui/Lacre.tsx`, como cera y partible |
| Entrada desenfocada/sobreexpuesta | `EntradaScroll` / `ScrollIn` | Entradas por momento (`useAparece` + CSS) |
| Pliegue con `grid-rows` | `neurometafisica-v1/ui/Pliegue` | Formulario ↔ confirmación |
| Teléfono con prefijo + país por `/api/geo` | `lista-de-espera/ui/WaitlistForm` | `ui/FormularioInvitacion.tsx` |

**No se reutilizó, a propósito:** el haz WebGL (`LaserFlow`, three.js, ~600 KB),
Lenis (secuestra el scroll y competiría con el arrastre del hilo) y las rejillas
WebGL. **Animación:** GSAP (ya en el proyecto) para la apertura y el despliegue de la invitación;
`requestAnimationFrame` propio para el hilo y la lluvia; CSS para el resto.

### Dependencias

Ninguna nueva. `libphonenumber-js` ya estaba instalada (es el motor de
`react-phone-number-input`) y se declaró en `package.json` **en la misma versión
instalada (1.13.9)**: la validación del servidor la necesita sin los
componentes de React. El lockfile solo cambia en esa declaración.

### Supabase

SQL ejecutado y verificado por Bruno el 9/12/2026 (las 12 comprobaciones de
`docs/lista-de-espera-vao-verificacion.sql` correctas). El script está en
`docs/lista-de-espera-vao.sql` (idempotente; no se debe cambiar sin una
migración aparte y autorizada).

| Objeto | Para qué |
| --- | --- |
| `vao_waitlist_visits` | Una fila por navegador: número de llegada, hash del identificador, `unlocked_at`, UTM de la primera llegada |
| `vao_waitlist_registrations` | Registros: nombre, email, WhatsApp E.164, "¿Por qué ahora?", `invitation_code` (`VAO · 0412`) |
| `vao_waitlist_position_production_seq` / `_test_seq` | Contadores atómicos separados: las pruebas no consumen números reales |
| `vao_waitlist_arrive` / `_unlock` / `_register` | Únicas puertas de entrada; solo las ejecuta `service_role` |

- **Número = orden de llegada**, no de registro. Lo asigna la base la primera
  vez que un navegador entra (`POST /api/lista-de-espera-vao/llegada`). Puede
  haber huecos (quien no se registra conserva su número).
- **Identidad anónima:** cookie `vao_llegada` httpOnly (1 año, solo para
  `/api/lista-de-espera-vao`); a la base llega su SHA-256. Las pestañas
  simultáneas se serializan con `navigator.locks`. Incógnito, cookies borradas,
  otro dispositivo u otro navegador (incluido el navegador interno de Instagram
  o WhatsApp frente a Safari/Chrome) = llegada nueva.
- **Seguridad:** RLS sin policies; `anon` y `authenticated` sin permisos;
  `service_role` solo SELECT/INSERT (no borra ni modifica registros, ni la
  posición de una llegada). El registro exige haber resuelto la clave en el
  servidor (`unlocked_at`).

### Variables de entorno

| Variable | Dónde | Nota |
| --- | --- | --- |
| `SUPABASE_URL` | Vercel (Production + Preview) y `.env.local` | Ya existe para otras landings |
| `SUPABASE_SERVICE_ROLE_KEY` | Ídem | **Obligatoria**: con la ANON_KEY la landing no registra (fallo cerrado) |
| `VAO_SIMULAR_BASE=1` | Solo `.env.local`, opcional | Base en memoria para probar sin Supabase; ignorada en Vercel Production |

El entorno (`production`/`test`) lo decide el servidor
(`servidor/entorno.ts`): `production` solo con `VERCEL_ENV=production` **y**
`ENVIO_REAL_ACTIVO = true`.

### Validaciones (9/12/2026)

| Validación | Resultado | Notas |
| --- | --- | --- |
| Lint (archivos de la landing, API, layout raíz, filtro de tracking) | ✅ 0 problemas | El lint completo del proyecto sigue con 11 errores **preexistentes** en otras landings |
| `npx tsc --noEmit` | ✅ | |
| `npm run build` | ✅ | `/lista-de-espera-vao` estática (○); las 3 APIs dinámicas (ƒ). Ver "Riesgos" |
| Ritual completo, 16 tamaños (320→2560 + 844×390 y 667×375 apaisados) | ✅ | Hilo → clave → apertura → formulario → registro → 99 %; sin desborde horizontal ni errores de consola |
| Gesto táctil real (360×740 y 390×844, eventos touch) | ✅ | También en el build de producción |
| Teclado (mantener Espacio) | ✅ | 2 puntadas en 1,4 s; soltar conserva lo avanzado; foco pasa a la clave |
| Movimiento reducido | ✅ | Lluvia quieta con la pista fija; recorrido completo; foco al título de la invitación |
| Easter egg del logo | ✅ | Nada con 12 toques; el 13.º escribe el mensaje |
| Pista dorada | ✅ | Detectada en el canvas; secuencia `1 3 - 0 3` |
| API: otro origen / sin cookie / sin clave / datos inválidos / trampa / cuerpo enorme | ✅ | 403 / 403 / 403 / 400 / 400 / 400 |
| API: número propuesto por el cliente | ✅ ignorado | La base asigna el de llegada |
| API: reenvío del mismo navegador / email repetido | ✅ | Mismo número / 409 «Ese email ya está en la lista.» |
| SQL en PGlite (Postgres 17) | ✅ 41/41 | Antes de entregarlo |
| Tracking en `/lista-de-espera-vao` | ✅ inactivo | Sin GTM/Pixel/Clarity en el DOM ejecutado; `noindex, nofollow` |

#### Rendimiento (Lighthouse 12, móvil simulado, laboratorio, build de producción local)

| Medida | Resultado | Objetivo |
| --- | --- | --- |
| Accesibilidad / Buenas prácticas | 100 / 100 | — |
| CLS | 0,005 | ≤ 0,1 ✅ |
| FCP | 1,2–1,8 s | — |
| LCP (el logo) | **6,5–7,1 s** | ≤ 2,5 s ❌ |
| TBT | 280–1 790 ms (muy variable entre pasadas) | — |
| INP | No medido (requiere datos reales de uso) | ≤ 200 ms |

**Fluidez de las animaciones (Safari iOS).** Todo lo que se mueve anima solo
`transform` y `opacity` (sin filtros, sin `backdrop-filter`, sin variables CSS
por cuadro, sin `box-shadow` ni `background-position` animados); el grano del
papel es un patrón fijo, no `feTurbulence`; el hilo va en tres capas y dibuja
una vez por cuadro; cada trozo del lacre es su propia capa; la lluvia baja a
~8 fps mientras se tira o se abre el sobre (`ui/carga.ts`). Medido con CPU 4×
más lenta (emulación): fotogramas lentos al tirar del hilo **22 → 2**, p95
**35 → 7 ms**; en la apertura p95 **28 → 14 ms**. Sin tareas largas durante el
arrastre. **No medido en un iPhone real.**

Ya optimizado en la landing: la invitación (con react-phone-number-input,
~440 KB) y GSAP se cargan bajo demanda al soltar el hilo; la lluvia arranca en
reposo y sin `shadowBlur`; el logo no empieza con opacidad 0 (era invisible
para el LCP).

**Causa principal del LCP, PREEXISTENTE y global:** el layout raíz precarga en
TODAS las rutas las fuentes de todas las landings (14 archivos, 622 KB en esta
página; solo 4 son de ésta). Experimento (revertido): con `preload: false` en
las 9 fuentes del raíz que esta landing no usa, **LCP 3,8–4,2 s** y fuentes
151 KB. Es un cambio en `src/app/layout.tsx` que toca a todas las landings:
**pendiente de autorización** como cambio aparte.

**Todo lo anterior es emulación** (Edge headless vía DevTools). **No se probó en
dispositivos físicos** ni dentro del navegador de Instagram o WhatsApp: hay que
hacerlo en el preview.

### Riesgos conocidos

- **Fuentes de Google en Turbopack (preexistente).** `next build` falla a
  veces con "next/font/google queries have exactly one entry"; reproducido en
  `master` limpio. En `next dev` el fallo **queda cacheado**: si aparece, parar
  el servidor y borrar `.next`. Arreglo de fondo probable: Next 16.3.x (cambio
  global, fuera de esta landing).
- La pista está en el JavaScript del navegador (la secuencia de la lluvia):
  es un acertijo, no una credencial.
- El límite de frecuencia de la API es en memoria por instancia: frena
  repeticiones, no ataques distribuidos (para eso, Firewall de Vercel).

### Lanzamiento (todo con autorización explícita, en el mismo cambio)

1. Resolver privacidad (texto + política) y, si hace falta, guardar
   `privacy_accepted_at` / `privacy_version` (las columnas ya existen).
2. Fijar la hora del 13/03 en `config.ts` (y qué pasa al llegar a cero).
3. `ENVIO_REAL_ACTIVO = true` en `config.ts`.
4. Quitar `/lista-de-espera-vao` de `src/lib/rutas-sin-tracking.ts`.
5. Quitar el `noindex` del layout si debe indexarse.
6. ✅ Hecho en la rama: `next.config.ts`, la raíz de `lp.pilarsousa.es` pasa de `/volver-al-origen`
   a `/lista-de-espera-vao`; `/lista-de-espera-3` y `/lista-de-espera-3.0` (y sus
   `/gracias`) también llevan a `/lista-de-espera-vao`.
7. Comprobar `SUPABASE_SERVICE_ROLE_KEY` en Vercel Production.
8. Merge a `master` → deploy.

### Pendiente

| Tarea | Estado |
| --- | --- |
| Push de la rama | ✅ `origin/lista-de-espera-vao` |
| Acceso al proyecto de Vercel / preview | 🚫 Bloqueado |
| Prueba en iPhone/Android reales e in-app (Instagram, WhatsApp) | ⏳ En el preview |
| Revisión del sonido | ⏳ Bruno / Pilar |
| Microtextos FUNCIONALES de `content.ts` (errores, "Clave", "Abrir", "Sonido") | ⏳ Revisión |
| Hora del 13/03 y comportamiento en cero | ⏳ Pendiente del cliente |
| Privacidad | ⏳ Bloquea registros reales |
