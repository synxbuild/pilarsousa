import type { Metadata, Viewport } from "next";
import { faltanDatosLegales } from "@/lib/legal";
import "./privacidad.css";

/*
  /privacidad — aviso legal, política de privacidad y cookies de todo el sitio.

  Enlazada desde el formulario de la lista de espera VAO ("Al registrarte
  aceptas la política de privacidad."). Página estática, sin JavaScript propio.

  Mientras falten los datos del titular (src/lib/legal.ts) no se indexa: una
  página legal con huecos no debe aparecer en buscadores. En cuanto estén, se
  indexa sola.

  Estilos: privacidad.css, solo en esta ruta (mismo criterio que las landings).
*/
export const metadata: Metadata = {
  title: "Aviso legal, privacidad y cookies · Pilar Sousa",
  description: "Quién es el responsable de este sitio, qué datos se tratan, para qué y cómo ejercer tus derechos.",
  robots: { index: !faltanDatosLegales(), follow: true },
};

export const viewport: Viewport = {
  themeColor: "#06190F",
};

export default function LayoutPrivacidad({ children }: { children: React.ReactNode }) {
  return children;
}
