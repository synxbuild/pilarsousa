import "server-only";

/*
  La clave del sobre. Vive SOLO en el servidor: el navegador manda lo que
  escribió la persona y recibe sí o no, nunca la respuesta.

  Es un acertijo narrativo, no una credencial: la pista está a la vista (la
  fecha y las letras doradas de la lluvia). La seguridad de los datos no
  depende de ella.

  Vale cualquier forma de escribir la FECHA 13 de marzo (día y mes):

    · con cualquier separador o ninguno
        1303 · 13-03 · 13 03 · 13·03 · 13.03 · 13/03 · 13_03 · 13:03 · 13,03
        13|03 · 13–03 · 13 — 03 · 13 / 03 …
    · sin el cero del mes
        13-3 · 13/3 · 13.3 · 13 3 · 133
    · con el mes en letras (mayúsculas, tildes y espacios dan igual)
        13 de marzo · 13 marzo · 13marzo · 13 mar · 13-mar · marzo 13

  No valen: el orden mes-día (03-13), números sueltos (13, 03) ni otras
  fechas.
*/

/* Todo lo que puede ir entre el día y el mes: espacios, guiones de todo tipo,
   puntos (también los centrados), barras, dos puntos, comas, apóstrofos… */
const SEPARADORES = /[\s\-‐‑‒–—―−·•∙⋅・.\/\\_:,;|'’*+~]/g;

/* Solo cifras, ya sin separadores. */
const EN_CIFRAS = new Set(["1303", "133"]);

/* El mes en letras, delante o detrás del día. */
const EN_LETRAS = /^(?:13(?:de)?(?:marzo|mar)|(?:marzo|mar)13)$/;

export function claveCorrecta(entrada: string): boolean {
  if (entrada.length > 40) return false;
  const limpia = entrada
    .normalize("NFKD") // cifras de ancho completo → normales; tildes aparte
    .replace(/[̀-ͯ]/g, "") // …y fuera las tildes
    .toLowerCase()
    .replace(SEPARADORES, "");
  return EN_CIFRAS.has(limpia) || EN_LETRAS.test(limpia);
}
