/*
  Geometría del escenario del sobre, en unidades de viewBox.

  Todo el escenario (sobre + zona del hilo colgando) mide 400 × 440. El sobre
  ocupa la franja de arriba (400 × 280) y el resto es donde cuelga el cabo del
  hilo. Las capas HTML (solapa, tarjeta, lacre, tirador) se colocan con
  porcentajes derivados de estos números, así que escalan juntas con el ancho.
*/
export const ESCENA = { ancho: 400, alto: 440 } as const;
export const SOBRE_ALTO = 280;

/** Centro del lacre: el nudo donde se cruzan las dos vueltas del hilo. */
export const NUDO = { x: 200, y: 150 } as const;

/** Donde descansa el tirador al final del cabo que cuelga. */
export const REPOSO = { x: 214, y: 326 } as const;

/** Puntadas, en el orden en que saltan: primero las de fuera, la última junto al nudo. */
export const PUNTADAS_XY = [
  { x: 34, y: 150 },
  { x: 366, y: 150 },
  { x: 200, y: 26 },
  { x: 200, y: 256 },
  { x: 286, y: 150 },
] as const;

/** Porcentajes para posicionar capas HTML dentro del escenario. */
export const pctX = (x: number) => `${(x / ESCENA.ancho) * 100}%`;
export const pctY = (y: number) => `${(y / ESCENA.alto) * 100}%`;
