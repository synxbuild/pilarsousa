/* libphonenumber-js y no react-phone-number-input: aquél es el motor de éste
   (mismos metadatos "min") sin los componentes de React, que no se pueden
   cargar en una ruta de API. Así esta validación corre igual en el navegador
   y en el servidor. */
import { isValidPhoneNumber } from "libphonenumber-js/min";

/*
  Validación del formulario de la invitación.

  La usan el navegador (para responder al momento) Y el servidor (que vuelve a
  validar todo: lo que llega del navegador no se cree). Los límites coinciden
  con las restricciones de la base (vao_waitlist_registrations), así que un
  dato que pasa aquí no puede romper un CHECK allí.
*/

export type CampoInvitacion = "nombre" | "email" | "whatsapp" | "porQueAhora";

export type DatosInvitacion = Record<CampoInvitacion, string>;

export const LIMITES = {
  nombre: 120,
  email: 254,
  porQueAhora: 500,
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164 = /^\+[1-9]\d{6,14}$/;

export function validarCampo(campo: CampoInvitacion, valor: string): boolean {
  const v = valor.trim();
  switch (campo) {
    case "nombre":
      return v.length >= 1 && v.length <= LIMITES.nombre;
    case "email":
      return v.length >= 3 && v.length <= LIMITES.email && EMAIL.test(v);
    case "whatsapp":
      /* El componente de teléfono ya entrega E.164 (+34600000000) con el
         prefijo del país elegido; isValidPhoneNumber comprueba que sea un
         número posible para ese país, no solo que tenga dígitos. */
      return E164.test(v) && isValidPhoneNumber(v);
    case "porQueAhora":
      return v.length >= 1 && v.length <= LIMITES.porQueAhora;
  }
}

export const CAMPOS: readonly CampoInvitacion[] = [
  "nombre",
  "email",
  "whatsapp",
  "porQueAhora",
];

/** Campos que no pasan la validación (vacío = todo correcto). */
export function validarInvitacion(datos: DatosInvitacion): CampoInvitacion[] {
  return CAMPOS.filter((c) => !validarCampo(c, datos[c] ?? ""));
}
