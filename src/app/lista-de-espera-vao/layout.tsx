import type { Metadata, Viewport } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./lista-de-espera-vao.css";

/*
  Lista de espera VAO — servida en /lista-de-espera-vao.

  ⚠️ EN DESARROLLO (rama lista-de-espera-vao). Landing NUEVA y separada: no es
  /volver-al-origen (la lista de espera de la tercera edición) ni
  /lista-de-espera (el borrador del rediseño). En esta rama ya es el destino
  de la raíz de lp.pilarsousa.es (next.config.ts): no llevar a master sin
  revertir antes lo de abajo.

  Mientras esté en desarrollo:
  · noindex, nofollow (abajo);
  · sin tracking: está en src/lib/rutas-sin-tracking.ts;
  · llegadas y registros al contador de PRUEBA: ENVIO_REAL_ACTIVO en
    src/components/lista-de-espera-vao/config.ts.
  Las tres cosas se revierten a la vez, con autorización, el día del
  lanzamiento (ver docs/HANDOFF.md, "Lista de espera VAO").

  ── FUENTES ──
  Las del brief:
  · Cormorant Garamond (titulares y números editoriales): ya la declara el
    layout raíz (--font-cormorant), con sus cursivas.
  · Inter Tight (textos y campos) y JetBrains Mono (consola, contador,
    etiquetas): se declaran AQUÍ y no en el raíz, para que solo se descarguen
    en esta landing. El resto de rutas no las conoce.

  Estilos: lista-de-espera-vao.css, junto a este layout, todo bajo .vao-scope.
  Solo se carga en esta ruta (el mismo criterio que neurometafisica-v1), en vez
  de sumarse a globals.css, que se descarga en todas.
*/

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  /* El favicon NO se declara aquí: un `icons` en este layout reemplazaría
     enteros los de la raíz de app/ (también el de iOS y el de Android). */
  robots: { index: false, follow: false },
  title: "Lista de espera VAO (en preparación) | Pilar Sousa",
};

/* La barra del navegador del móvil (y de los navegadores de Instagram y
   WhatsApp) toma el negro verdoso del fondo en vez del blanco por defecto. */
export const viewport: Viewport = {
  themeColor: "#06190F",
  colorScheme: "dark",
};

export default function ListaDeEsperaVaoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`vao-scope ${interTight.variable} ${jetbrainsMono.variable}`}>{children}</div>
  );
}
