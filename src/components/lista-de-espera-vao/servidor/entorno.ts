import "server-only";
import { ENVIO_REAL_ACTIVO } from "@/components/lista-de-espera-vao/config";

/*
  En qué contador escribe esta petición.

  'production' SOLO si se cumplen las dos cosas:
    · el deploy es el de producción de Vercel (VERCEL_ENV=production), y
    · el interruptor ENVIO_REAL_ACTIVO de config.ts está encendido.

  En cualquier otro caso —local, previews, o producción antes del
  lanzamiento— se usa 'test', que en Supabase lleva su propio contador. Así ni
  las pruebas ni los previews consumen números de la lista real.

  Lo decide el servidor, nunca el navegador.
*/
export type EntornoVao = "production" | "test";

export function entornoVao(): EntornoVao {
  return process.env.VERCEL_ENV === "production" && ENVIO_REAL_ACTIVO
    ? "production"
    : "test";
}
