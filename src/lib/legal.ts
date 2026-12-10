/*
  Datos legales del sitio: los usa /privacidad (aviso legal, privacidad y
  cookies) y el registro de la lista de espera VAO, que guarda qué versión de
  la política se aceptó.

  ⚠️ LOS DATOS DEL TITULAR ESTÁN PENDIENTES. En España el aviso legal (LSSI-CE,
  art. 10) y la política de privacidad (RGPD, art. 13) exigen identificar al
  responsable: nombre o razón social, NIF, domicilio y un email de contacto. No
  constan en ningún sitio del proyecto y no se inventan: mientras valgan null,
  /privacidad los muestra resaltados como "pendiente". Hay que rellenarlos
  antes de publicar (ver docs/HANDOFF.md, "Lanzamiento").

  Si el titular es una sociedad, añadir también sus datos registrales en
  `registro` (Registro Mercantil, tomo, folio, hoja).
*/

export type DatoLegal = string | null;

export const TITULAR: {
  nombre: DatoLegal;
  nif: DatoLegal;
  domicilio: DatoLegal;
  email: DatoLegal;
  registro: DatoLegal;
} = {
  nombre: null, // p. ej. "Pilar Sousa [apellidos]" o la razón social
  nif: null,
  domicilio: null,
  email: null, // email para ejercer derechos y contactar
  registro: null, // solo si es una sociedad
};

/** Marca con la que se presenta el sitio. */
export const MARCA = "Pilar Sousa®";

/**
 * Versión de la política de privacidad. Se guarda con cada registro de la
 * lista de espera VAO (privacy_version, máx. 40 caracteres): al cambiar el
 * texto de /privacidad de forma relevante, cambiar también esta fecha.
 */
export const PRIVACIDAD_VERSION = "2026-12-10";

/** La misma fecha, para mostrarla. */
export const PRIVACIDAD_ACTUALIZADA = "10 de diciembre de 2026";

export const faltanDatosLegales = () =>
  [TITULAR.nombre, TITULAR.nif, TITULAR.domicilio, TITULAR.email].some((d) => !d);

/**
 * El aviso "Al registrarte aceptas la política de privacidad." del formulario
 * VAO se muestra SOLO cuando /privacidad está completa (decisión de Bruno,
 * 10/12/2026: oculto hasta tener los datos de Pilar). Mientras no se muestra,
 * tampoco se guarda en la base que se aceptó la política: nadie la ha visto.
 * Al rellenar TITULAR, el aviso aparece solo.
 */
export const avisoPrivacidadVisible = () => !faltanDatosLegales();
