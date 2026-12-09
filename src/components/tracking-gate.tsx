"use client";

/*
  Envuelve el tracking del layout raíz y no lo renderiza en las rutas de
  RUTAS_SIN_TRACKING (src/lib/rutas-sin-tracking.ts).

  Es un componente de cliente porque el layout raíz es de servidor y no conoce
  la ruta sin leer headers(), que volvería dinámicas TODAS las páginas del
  sitio. usePathname sí la conoce en el prerender de cada página, así que el
  HTML estático ya sale sin los scripts y no hay diferencia de hidratación.

  En el resto de rutas devuelve sus hijos tal cual: para las landings que ya
  están publicadas, el tracking se comporta exactamente igual que antes.
*/
import { usePathname } from "next/navigation";
import { esRutaSinTracking } from "@/lib/rutas-sin-tracking";

export function TrackingGate({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  if (esRutaSinTracking(ruta)) return null;
  return <>{children}</>;
}
