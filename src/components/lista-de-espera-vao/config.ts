/*
  Lista de espera VAO — configuración técnica de la landing.

  Siguiendo la convención del proyecto, cada landing tiene su carpeta en
  src/components/<landing>/ (sections/, ui/, content.ts) y NO importa nada de
  otra landing. En particular, no se reutiliza nada de /volver-al-origen (la
  publicada) ni de /lista-de-espera (el borrador del rediseño): un componente
  compartido haría que cada retoque de ésta se filtrara a aquéllas.

  ⚠️ PROMPT 1: SOLO INFRAESTRUCTURA. Aquí no hay copy ni campos de formulario;
  eso llega en el PROMPT 2 (content.ts y ui/WaitlistForm.tsx, a imagen de las
  otras dos listas de espera).
*/

/** Ruta interna de la landing. La URL pública definitiva todavía no está decidida. */
export const RUTA = "/lista-de-espera-vao";

/**
 * Página de gracias. Todavía no existe: se crea en el PROMPT 2 junto con el
 * formulario. Queda declarada para que el formulario la importe de aquí.
 */
export const GRACIAS_PATH = `${RUTA}/gracias`;

/**
 * Origen del lead en el CRM. Distinto del de las otras dos listas de espera
 * (`volver-al-origen-waitlist` y `lista-de-espera-borrador`) para que los
 * registros de esta landing no se mezclen con los suyos.
 */
export const LEAD_SOURCE = "lista-de-espera-vao";

/**
 * Interruptor del envío real del formulario. Con `false`, el formulario del
 * PROMPT 2 tiene que validar y simular el envío SIN llamar a /api/register
 * (que reenvía a GoHighLevel y genera leads reales).
 *
 * Se pasa a `true` sólo con autorización explícita, cuando el formulario y su
 * destino estén definidos y probados.
 */
export const ENVIO_REAL_ACTIVO = false;
