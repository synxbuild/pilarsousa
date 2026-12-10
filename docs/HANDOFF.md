# Handoff técnico — Pilar Sousa

Estado y pendientes por landing. Cada landing nueva suma su propia sección; no
se borran las anteriores.

---

## Lista de espera VAO

> **Estado: PUBLICADA el 10/12/2026** en la raíz de `lp.pilarsousa.es` (y en
> `/lista-de-espera-3`, `/lista-de-espera-3.0`), con contador **real** de Supabase
> (`ENVIO_REAL_ACTIVO = true`) y tracking activo. Sigue con `noindex` (no se
> decidió indexarla). Aviso de privacidad del formulario **oculto** hasta tener
> los datos del titular (`src/lib/legal.ts`); `/privacidad` existe pero no está
> enlazada.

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
| Email ya registrado, desde cualquier navegador | No se crea nada ni se muestra número: «Ese email ya está en la lista.» |
| Sonido | Incluido, apagado por defecto, para valorarlo |
| Cuenta atrás | 13/03/**2027** a las **19:00 de Madrid** (provisional, puede cambiar: `config.ts`). Al llegar a cero: **pendiente** (se queda en 00) |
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

SQL inicial ejecutado y verificado por Bruno el 9/12/2026 (las 12 comprobaciones de
`docs/lista-de-espera-vao-verificacion.sql` correctas). El script está en
`docs/lista-de-espera-vao.sql` (idempotente; no se debe cambiar sin una
migración aparte y autorizada).

**Corrección del 10/12/2026, SQL aplicado:** Bruno ejecutó
`docs/lista-de-espera-vao-registros-v2.sql` desde el SQL Editor del proyecto
`omqgkvgzxnhmxrpjdryj` y confirmó que probó el registro y funciona. La captura
del resultado de la migración mostraba ambos contadores en cero antes de esa
prueba. El código de la aplicación usa ahora `_register_v2`, con entorno explícito.
Para una base nueva, ejecutar primero el SQL inicial y después esta migración.
No volver a ejecutar únicamente el inicial: restauraría la función antigua.

El fallo anterior devolvía `already_registered` con el primer código de la
visita, aunque se enviara un email distinto, y no guardaba esos nuevos datos.
La corrección elimina esa devolución y la restricción de un registro por visita.
No se pueden recuperar los emails que el sistema anterior no llegó a insertar.

| Objeto | Para qué |
| --- | --- |
| `vao_waitlist_visits` | Una fila por navegador: número de llegada, hash del identificador, `unlocked_at`, UTM de la primera llegada |
| `vao_waitlist_registrations` | Una fila por inscripción: datos, `registration_position` e `invitation_code` (`VAO · 0412`). `arrival_position` conserva la referencia a la visita |
| `vao_waitlist_registration_counters` | Último número de inscripción por entorno; se actualiza en la misma transacción que el registro |
| `vao_waitlist_position_production_seq` / `_test_seq` | Solo cuentan visitas; no asignan invitaciones |
| `vao_waitlist_arrive` / `_unlock` / `_register_v2` | Entradas desde el servidor; solo las ejecuta `service_role`. `_register` queda como wrapper compatible durante el despliegue |

- **Número = orden de inscripción completada.** El trigger de INSERT asigna
  `registration_position` y `invitation_code`; las visitas sin alta no consumen
  números. Emails repetidos, errores y transacciones canceladas tampoco. El
  registro 100 recibe `VAO · 0100`; las cinco cifras no se recortan. El contador
  bloquea su fila por entorno para serializar altas concurrentes.
- **Datos existentes:** se conservan las filas y sus códigos. El siguiente alta
  continúa desde el mayor número ya asignado; la migración es repetible y no
  reinicia el contador ni renumera registros anteriores.
- **Emails:** únicos por entorno, normalizados con `lower(btrim(email))`, también
  dentro de la misma visita. Otro email desde el mismo navegador crea otra fila.
  La API responde 200 solo a `created` y 409 a duplicados. Comprueba el formato
  del email, no la existencia ni la titularidad del buzón; no envía confirmaciones.
- **Identidad anónima:** cookies `vao_llegada_production` / `vao_llegada_test`
  httpOnly (1 año, solo para
  `/api/lista-de-espera-vao`); a la base llega su SHA-256. Las pestañas
  simultáneas se serializan con `navigator.locks`. Incógnito, cookies borradas,
  otro dispositivo u otro navegador (incluido el navegador interno de Instagram
  o WhatsApp frente a Safari/Chrome) = visita nueva, sin reservar invitación.
  La cookie antigua se ignora para no reutilizar visitas de test en producción;
  `_register_v2` comprueba además el entorno de la visita.
- **Seguridad:** RLS sin policies; `anon` y `authenticated` sin permisos;
  `service_role` solo SELECT/INSERT en registros, UPDATE de `last_position` en
  contadores y de `last_seen_at`/`unlocked_at` en visitas. No borra ni edita altas
  existentes. El registro exige haber resuelto la clave en el servidor
  (`unlocked_at`). Funciones SECURITY INVOKER y `search_path` vacío.

Prueba reproducible: `npm run test:vao-db`, PostgreSQL aislado en memoria
(PGlite, dependencia solo de desarrollo). Reproduce el error original, migra la
misma base y comprueba conservación de datos, altas 0002/0003/0100, duplicados,
rollback del contador, entornos, permisos y repetición de la migración. No usa
credenciales ni escribe en Supabase. La ejecución en el panel y la prueba real
fueron confirmadas por Bruno después de estas comprobaciones.

Prueba de integración: tras `npm run build`, `npm run test:vao-api` levanta el
servidor de producción de Next contra ese PostgreSQL aislado mediante un
adaptador HTTP de RPC. Las 16 peticiones comprueban códigos 0001 a 0004, filas
persistidas, cookie de producción, duplicados 409, bloqueo sin clave/identidad,
datos inválidos y rechazo de respuestas SQL incoherentes. El cliente real de
Supabase y las rutas de Next se ejecutan sin simular `BaseVao`. Build, TypeScript
y lint de los archivos modificados correctos el 10/12/2026.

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

1. Privacidad: ✅ frase bajo el formulario («Al registrarte aceptas la política
   de privacidad.», enlace a `/privacidad` en otra pestaña) y página
   `/privacidad` (aviso legal, privacidad y cookies). Cada registro guarda
   `privacy_accepted_at` y `privacy_version` (`src/lib/legal.ts`).
   ⏸ **La frase está OCULTA** (decisión de Bruno, 10/12/2026) hasta tener los
   datos del titular: aparece sola al rellenarlos, y mientras no se ve no se
   guarda la aceptación.
   ⏳ **Falta rellenar los datos del titular** en `src/lib/legal.ts` (nombre o
   razón social, NIF, domicilio, email): hoy salen como «[Pendiente: …]» y la
   página no se indexa. Conviene que lo revise quien lleve lo legal.
   ⚠️ **Banner de cookies:** el layout raíz carga GTM, Meta Pixel y Clarity en
   todas las rutas sin pedir consentimiento; en España esas cookies lo exigen
   (LSSI-CE, art. 22.2). Afecta a todo el sitio, no solo a esta landing.
2. Hora del 13/03: ✅ provisional a las 19:00 de Madrid (`config.ts`). ⏳ Qué pasa al llegar a cero.
3. ✅ `ENVIO_REAL_ACTIVO = true` en `config.ts` (10/12/2026).
4. ✅ Quitada de `src/lib/rutas-sin-tracking.ts` (10/12/2026).
5. ⏳ Quitar el `noindex` del layout si debe indexarse (sin decidir).
6. ✅ `next.config.ts`, la raíz de `lp.pilarsousa.es` pasa de `/volver-al-origen`
   a `/lista-de-espera-vao`; `/lista-de-espera-3` y `/lista-de-espera-3.0` (y sus
   `/gracias`) también llevan a `/lista-de-espera-vao`.
7. ✅ `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_URL` existen en Vercel Production (desde el 24/7). Falta confirmar que apuntan al mismo proyecto de Supabase donde se ejecutó el SQL. Solo están en Production: un preview de la rama no tendrá base (añadirlas a Preview si se quiere probar ahí).
8. ✅ Merge a `master` → deploy (10/12/2026).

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
