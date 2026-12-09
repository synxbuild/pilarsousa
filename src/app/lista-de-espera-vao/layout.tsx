import type { Metadata } from "next";

/*
  Lista de espera VAO — servida en /lista-de-espera-vao.

  ⚠️ EN DESARROLLO (rama lista-de-espera-vao). Landing NUEVA y separada: no es
  /volver-al-origen (la lista de espera publicada, destino de la raíz de
  lp.pilarsousa.es) ni /lista-de-espera (el borrador del rediseño). No comparte
  componentes con ninguna de las dos, a propósito.

  Mientras esté en desarrollo:
  · noindex, nofollow (abajo);
  · sin tracking: está en src/lib/rutas-sin-tracking.ts;
  · sin envío real de formularios: ENVIO_REAL_ACTIVO en
    src/components/lista-de-espera-vao/config.ts.

  Las tres cosas se revierten a la vez, con autorización, el día del lanzamiento
  (ver docs/HANDOFF.md, "Lista de espera VAO").

  Estilos: tokens y reglas bajo .vao-scope, al final de src/app/globals.css,
  como las demás landings del proyecto.

  Fuentes: las que necesite el diseño se declaran en el PROMPT 2. Si hay que
  sumar una familia, va en el layout raíz como las demás del proyecto (allí es
  donde next/font las declara), con `preload: false` si sólo la usa esta
  landing, para no precargarla en todas las rutas.
*/

export const metadata: Metadata = {
  /* El favicon NO se declara aquí: un `icons` en este layout reemplazaría
     enteros los de la raíz de app/ (también el de iOS y el de Android). */
  robots: { index: false, follow: false },
  title: "Lista de espera VAO (en preparación) | Pilar Sousa",
};

export default function ListaDeEsperaVaoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="vao-scope">{children}</div>;
}
