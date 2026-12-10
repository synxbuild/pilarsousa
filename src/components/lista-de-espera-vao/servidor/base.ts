import "server-only";
import { getSupabase } from "@/lib/supabase";
import type { EntornoVao } from "@/components/lista-de-espera-vao/servidor/entorno";
import { PRIVACIDAD_VERSION, avisoPrivacidadVisible } from "@/lib/legal";

/*
  Acceso a la base de la lista de espera VAO.

  Todo pasa por las tres funciones del SQL (vao_waitlist_arrive, _unlock y
  _register), que solo puede ejecutar la service_role. Este módulo no lee ni
  escribe las tablas directamente.

  ── BASE SIMULADA (solo pruebas locales) ──
  Con VAO_SIMULAR_BASE=1 y FUERA de Vercel Production, se usa una copia en
  memoria con las mismas reglas que el SQL (número por llegada, un registro por
  visitante, email único). Sirve para probar el recorrido completo sin claves y
  sin escribir en Supabase. En producción esa variable se ignora.
*/

export type Utm = Partial<
  Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term", string>
>;

export type EstadoRegistro =
  | "created"
  | "already_registered"
  | "email_taken"
  | "locked"
  | "visit_not_found";

export type ResultadoRegistro = { estado: EstadoRegistro; codigo: string | null };

export type DatosRegistro = {
  nombre: string;
  email: string;
  whatsapp: string;
  porQueAhora: string;
};

export interface BaseVao {
  llegada(hash: string, entorno: EntornoVao, utm: Utm): Promise<{ desbloqueado: boolean }>;
  desbloquear(hash: string): Promise<boolean>;
  registrar(hash: string, datos: DatosRegistro): Promise<ResultadoRegistro>;
}

/* ── Supabase ─────────────────────────────────────────────────────────────── */

function baseSupabase(): BaseVao | null {
  const sb = getSupabase();
  if (!sb) return null;

  return {
    async llegada(hash, entorno, utm) {
      const { data, error } = await sb.rpc("vao_waitlist_arrive", {
        p_token_hash: hash,
        p_environment: entorno,
        p_utm_source: utm.utm_source ?? null,
        p_utm_medium: utm.utm_medium ?? null,
        p_utm_campaign: utm.utm_campaign ?? null,
        p_utm_content: utm.utm_content ?? null,
        p_utm_term: utm.utm_term ?? null,
      });
      if (error) throw new Error(`arrive: ${error.code ?? ""} ${error.message}`);
      const fila = (data as { unlocked: boolean }[] | null)?.[0];
      return { desbloqueado: Boolean(fila?.unlocked) };
    },

    async desbloquear(hash) {
      const { data, error } = await sb.rpc("vao_waitlist_unlock", { p_token_hash: hash });
      if (error) throw new Error(`unlock: ${error.code ?? ""} ${error.message}`);
      return data === true;
    },

    async registrar(hash, d) {
      const { data, error } = await sb.rpc("vao_waitlist_register", {
        p_token_hash: hash,
        p_name: d.nombre,
        p_email: d.email,
        p_whatsapp_e164: d.whatsapp,
        p_why_now: d.porQueAhora,
        /* Prueba del consentimiento: con el aviso visible ("Al registrarte
           aceptas la política de privacidad"), enviar ES aceptarla y se guarda
           cuándo (hora del servidor) y qué versión de /privacidad. Con el
           aviso oculto (faltan los datos del titular) no se guarda nada:
           nadie ha visto la política. */
        p_privacy_accepted_at: avisoPrivacidadVisible() ? new Date().toISOString() : null,
        p_privacy_version: avisoPrivacidadVisible() ? PRIVACIDAD_VERSION : null,
      });
      if (error) throw new Error(`register: ${error.code ?? ""} ${error.message}`);
      const fila = (data as { status: EstadoRegistro; invitation_code: string | null }[] | null)?.[0];
      if (!fila) throw new Error("register: sin respuesta");
      return { estado: fila.status, codigo: fila.invitation_code };
    },
  };
}

/* ── Simulada (en memoria, solo local) ────────────────────────────────────── */

type Visita = { posicion: number; desbloqueado: boolean; email: string | null };
type Memoria = { siguiente: number; visitas: Map<string, Visita>; emails: Set<string> };

const codigo = (n: number) => `VAO · ${n < 10000 ? String(n).padStart(4, "0") : n}`;

function baseSimulada(): BaseVao {
  const g = globalThis as typeof globalThis & { __vaoMemoria?: Memoria };
  const m = (g.__vaoMemoria ??= { siguiente: 1, visitas: new Map(), emails: new Set() });

  return {
    async llegada(hash) {
      let v = m.visitas.get(hash);
      if (!v) {
        v = { posicion: m.siguiente++, desbloqueado: false, email: null };
        m.visitas.set(hash, v);
      }
      return { desbloqueado: v.desbloqueado };
    },
    async desbloquear(hash) {
      const v = m.visitas.get(hash);
      if (!v) return false;
      v.desbloqueado = true;
      return true;
    },
    async registrar(hash, d) {
      /* Pausa artificial: deja ver el estado "enviando" al probar. */
      await new Promise((r) => setTimeout(r, 900));
      const v = m.visitas.get(hash);
      if (!v) return { estado: "visit_not_found", codigo: null };
      if (!v.desbloqueado) return { estado: "locked", codigo: null };
      if (v.email) return { estado: "already_registered", codigo: codigo(v.posicion) };
      const email = d.email.trim().toLowerCase();
      if (m.emails.has(email)) return { estado: "email_taken", codigo: null };
      m.emails.add(email);
      v.email = email;
      return { estado: "created", codigo: codigo(v.posicion) };
    },
  };
}

/** La base a usar, o null si no hay ninguna configurada. */
export function baseVao(): BaseVao | null {
  if (process.env.VAO_SIMULAR_BASE === "1" && process.env.VERCEL_ENV !== "production") {
    return baseSimulada();
  }
  return baseSupabase();
}
