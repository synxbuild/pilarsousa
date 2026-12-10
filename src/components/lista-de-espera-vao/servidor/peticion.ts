import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { entornoVao } from "@/components/lista-de-espera-vao/servidor/entorno";

/*
  Utilidades de las tres rutas de la API de la lista de espera VAO:
  identidad anónima, mismo origen, límite de frecuencia y lectura del cuerpo.
*/

/* ── Identidad anónima ───────────────────────────────────────────────────────

   Cada navegador recibe un identificador aleatorio de 256 bits en una cookie
   httpOnly (el JavaScript de la página no puede leerla). A la base solo llega
   su SHA-256: aunque se filtrara la tabla, no serviría para hacerse pasar por
   nadie.

   No hay huella del dispositivo ni ningún dato personal: un navegador sin la
   cookie (incógnito, cookies borradas, otro dispositivo, otro navegador —y el
   navegador interno de Instagram o WhatsApp cuenta como otro—) es una llegada
   nueva. */

// Una visita de test no puede reutilizarse como identidad de producción.
const nombreCookie = () => `vao_llegada_${entornoVao()}`;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const UN_ANIO = 60 * 60 * 24 * 365;

export type Identidad = { token: string; hash: string; nueva: boolean };

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Lee la identidad de la cookie o crea una nueva (sin guardarla todavía). */
export async function leerIdentidad(): Promise<Identidad> {
  const almacen = await cookies();
  const actual = almacen.get(nombreCookie())?.value;
  if (actual && TOKEN.test(actual)) {
    return { token: actual, hash: hashToken(actual), nueva: false };
  }
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token), nueva: true };
}

/** ¿La petición llegó por HTTPS? (directo o detrás del proxy de Vercel) */
function esHttps(peticion: Request): boolean {
  return (
    peticion.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
    new URL(peticion.url).protocol === "https:"
  );
}

/**
 * Guarda la cookie de identidad. Solo viaja a /api/lista-de-espera-vao.
 *
 * `secure` depende del protocolo REAL de la petición, no del modo del
 * servidor: en Vercel (HTTPS) va siempre marcada; probando desde el móvil
 * contra la IP del ordenador (HTTP en la red local) no, porque Safari descarta
 * las cookies Secure sin HTTPS y el registro fallaría.
 */
export async function guardarIdentidad(identidad: Identidad, peticion: Request): Promise<void> {
  if (!identidad.nueva) return;
  (await cookies()).set(nombreCookie(), identidad.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: esHttps(peticion),
    path: "/api/lista-de-espera-vao",
    maxAge: UN_ANIO,
  });
}

/* ── Mismo origen ────────────────────────────────────────────────────────────
   Las tres rutas solo aceptan peticiones hechas desde la propia página. Un
   formulario de otro sitio no puede usarlas. */
export function esMismoOrigen(peticion: Request): boolean {
  const origen = peticion.headers.get("origin");
  if (!origen) return false;
  try {
    return new URL(origen).host === peticion.headers.get("host");
  } catch {
    return false;
  }
}

/* ── Límite de frecuencia ────────────────────────────────────────────────────
   En memoria y por instancia del servidor: frena repeticiones y scripts
   simples, no un ataque distribuido (para eso haría falta el Firewall de
   Vercel). La integridad real la garantiza la base: un email no puede tener dos
   registros en el mismo entorno y cada alta guardada recibe un número único. */
type Cubo = { n: number; desde: number };
const cubos = new Map<string, Cubo>();

export function dentroDelLimite(
  peticion: Request,
  ruta: string,
  maximo: number,
  ventanaMs = 60_000,
): boolean {
  const ip =
    peticion.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    peticion.headers.get("x-real-ip") ||
    "local";
  const clave = `${ruta}:${ip}`;
  const ahora = Date.now();
  const cubo = cubos.get(clave);
  if (!cubo || ahora - cubo.desde > ventanaMs) {
    cubos.set(clave, { n: 1, desde: ahora });
    if (cubos.size > 5000) {
      for (const [k, c] of cubos) if (ahora - c.desde > ventanaMs) cubos.delete(k);
    }
    return true;
  }
  cubo.n += 1;
  return cubo.n <= maximo;
}

/* ── Cuerpo ──────────────────────────────────────────────────────────────────
   JSON pequeño o nada: lo demás se rechaza antes de tocar la base. */
const MAX_CUERPO = 4_000;

export async function leerJson(peticion: Request): Promise<Record<string, unknown> | null> {
  if (!peticion.headers.get("content-type")?.includes("application/json")) return null;
  const texto = await peticion.text();
  if (texto.length > MAX_CUERPO) return null;
  try {
    const datos: unknown = JSON.parse(texto);
    return datos && typeof datos === "object" && !Array.isArray(datos)
      ? (datos as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function texto(valor: unknown, max: number): string {
  return typeof valor === "string" ? valor.slice(0, max) : "";
}

export const SIN_CACHE = { "Cache-Control": "no-store" };
