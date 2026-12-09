import "server-only";

/*
  La clave del sobre. Vive SOLO en el servidor: el navegador manda lo que
  escribió la persona y recibe sí o no, nunca la respuesta.

  Es un acertijo narrativo, no una credencial: la pista está a la vista (la
  fecha y las letras doradas de la lluvia). La seguridad de los datos no
  depende de ella.

  Se aceptan los separadores habituales entre día y mes (confirmado):
  13-03 · 13·03 · 13 03 · 1303 · 13/03 (y 13.03).
*/
const RESPUESTA = "1303";
const SEPARADORES = /[\s\-‐‑‒–—―·•.\/_]/g;

export function claveCorrecta(entrada: string): boolean {
  if (entrada.length > 40) return false;
  return entrada.normalize("NFKC").replace(SEPARADORES, "") === RESPUESTA;
}
