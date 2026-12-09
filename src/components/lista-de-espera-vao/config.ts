/*
  Lista de espera VAO — configuración de la landing.

  Siguiendo la convención del proyecto, cada landing tiene su carpeta en
  src/components/<landing>/ y NO importa nada de otra landing. Lo que se
  aprovecha de /volver-al-origen, /lista-de-espera, Bootcamp o Neurometafísica
  se ha COPIADO y adaptado aquí, nunca importado: un componente compartido haría
  que cada retoque de ésta se filtrara a aquéllas.
*/

/** Ruta interna de la landing. */
export const RUTA = "/lista-de-espera-vao";

/**
 * Origen del lead. Distinto del de las otras dos listas de espera
 * (`volver-al-origen-waitlist` y `lista-de-espera-borrador`).
 */
export const LEAD_SOURCE = "lista-de-espera-vao";

/**
 * Interruptor de la lista REAL.
 *
 * Con `false`, todas las llegadas y todos los registros van al contador de
 * PRUEBA de Supabase (environment = 'test'), también en producción. Así nada
 * de lo que se haga antes del lanzamiento consume números de la lista real.
 *
 * Se pasa a `true` solo con autorización, el día del lanzamiento y con la
 * privacidad resuelta. Aun en `true`, fuera de Vercel Production se sigue
 * usando el contador de prueba (ver servidor/entorno.ts).
 */
export const ENVIO_REAL_ACTIVO = false;

/* ── Cuenta atrás ─────────────────────────────────────────────────────────── */

/**
 * ⚠️ HORA PROVISIONAL. El año (2027) está confirmado; la hora NO. Hasta que se
 * decida, apunta a las 00:00 de Madrid. Cambiar la hora es cambiar este objeto:
 * nada más en el código depende de ella.
 *
 * Está en hora de Madrid; el desfase se calcula con Intl (ver cuentaAtras.ts),
 * así que el cambio de horario no lo rompe.
 */
export const FECHA_EVENTO = {
  year: 2027,
  month: 3,
  day: 13,
  hour: 0,
  minute: 0,
  provisional: true,
} as const;

export const ZONA_HORARIA = "Europe/Madrid";

/**
 * Qué pasa al llegar a cero: PENDIENTE de decidir. Mientras tanto el contador
 * se queda en 00 y no cambia nada más de la página.
 */
export const AL_LLEGAR_A_CERO = "quedarse-en-cero" as const;

/* ── Ritual ──────────────────────────────────────────────────────────────── */

/** Puntadas que saltan al tirar del hilo. */
export const PUNTADAS = 5;

/** Toques al logo para el mensaje escondido. */
export const TOQUES_LOGO = 13;

/** Progreso del sistema: se detiene en 87 al entrar y en 99 al registrarse. */
export const PROGRESO_INICIAL = 87;
export const PROGRESO_FINAL = 99;
