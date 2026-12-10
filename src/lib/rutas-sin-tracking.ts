/*
  Rutas donde el layout raíz NO carga ningún tracking: ni GTM, ni Meta Pixel,
  ni Clarity, ni Vercel Analytics, ni el conteo de visitas de Sierra.

  Existe para las landings en desarrollo. El tracking está en el layout raíz y
  por eso se dispara en todas las rutas, también en los deploys de preview: sin
  esta lista, cada visita de prueba a una landing a medio hacer sumaría
  PageViews al Pixel y visitas al panel, y ensuciaría las métricas reales.

  Cada entrada cubre la ruta y todo lo que cuelga de ella (/x y /x/gracias).

  ⚠️ AL LANZAR UNA LANDING, SE QUITA DE AQUÍ. Mientras siga en la lista, esa
  landing no mide nada. Y si se le pone un rewrite (por ejemplo, la raíz de
  lp.pilarsousa.es apuntando a ella) sin quitarla antes, el servidor la verá
  como excluida y el navegador como "/": el tracking aparecerá a medias.
*/
export const RUTAS_SIN_TRACKING: readonly string[] = [
  /* Vacía. /lista-de-espera-vao salió de aquí el 10/12/2026, al publicarse en
     la raíz de lp.pilarsousa.es (con el rewrite, seguir excluida dejaba el
     tracking a medias). */
];

export function esRutaSinTracking(ruta: string | null): boolean {
  if (!ruta) return false;
  return RUTAS_SIN_TRACKING.some(
    (base) => ruta === base || ruta.startsWith(`${base}/`),
  );
}
