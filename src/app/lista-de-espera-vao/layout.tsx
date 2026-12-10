import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./lista-de-espera-vao.css";

/*
  Lista de espera VAO — servida en /lista-de-espera-vao.

  PUBLICADA el 10/12/2026 en la raíz de lp.pilarsousa.es (rewrite en
  next.config.ts). Landing separada: no es /volver-al-origen (la lista de
  espera de la tercera edición) ni /lista-de-espera (el borrador del rediseño).

  Estado al publicar (ver docs/HANDOFF.md, "Lista de espera VAO"):
  · contador REAL (ENVIO_REAL_ACTIVO en config.ts) y tracking activo;
  · noindex, nofollow todavía (abajo): no se decidió indexarla;
  · aviso de privacidad oculto hasta tener los datos del titular
    (src/lib/legal.ts).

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

/* Copia local de Inter Tight (Google Fonts, latin, pesos 300–600).
   Evita el fallo de Turbopack con las URL /l/font?kit= que Google devuelve
   en algunos builds. Fuente y licencia: public/fonts/Inter_Tight/. */
const interTight = localFont({
  src: "../../../public/fonts/Inter_Tight/InterTight-latin-variable.woff2",
  variable: "--font-inter-tight",
  weight: "300 600",
  style: "normal",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "../../../public/fonts/JetBrains_Mono/JetBrainsMono-latin-variable.woff2",
  variable: "--font-jetbrains-mono",
  weight: "400 700",
  display: "swap",
});

/* Miniatura del inicio para WhatsApp y otras vistas previas de enlaces. */
const imagenParaCompartir = {
  url: "https://lp.pilarsousa.es/lista-de-espera-vao/preview-inicio-v1.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Volver al Origen se está reiniciando…",
};

export const metadata: Metadata = {
  /* El favicon NO se declara aquí: un `icons` en este layout reemplazaría
     enteros los de la raíz de app/ (también el de iOS y el de Android). */
  robots: { index: false, follow: false },
  title: "Lista de espera VAO | Pilar Sousa",
  /* El copy aprobado del sobre: es lo que muestra la vista previa al compartir
     el enlace (WhatsApp, Instagram). */
  description: "Hay algo que todavía no podemos contarte. Pero puedes ser de las primeras personas en recibirlo.",
  openGraph: {
    title: "Lista de espera VAO | Pilar Sousa",
    description: "Hay algo que todavía no podemos contarte. Pero puedes ser de las primeras personas en recibirlo.",
    type: "website",
    locale: "es_ES",
    images: [imagenParaCompartir],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lista de espera VAO | Pilar Sousa",
    description: "Hay algo que todavía no podemos contarte. Pero puedes ser de las primeras personas en recibirlo.",
    images: [{ url: imagenParaCompartir.url, alt: imagenParaCompartir.alt }],
  },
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
