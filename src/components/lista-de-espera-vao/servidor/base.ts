import "server-only";
import { getSupabase } from "@/lib/supabase";
import { entornoVao, type EntornoVao } from "@/components/lista-de-espera-vao/servidor/entorno";
import { PRIVACIDAD_VERSION, avisoPrivacidadVisible } from "@/lib/legal";

/*
  Acceso a la base de la lista de espera VAO.

  Todo pasa por las tres funciones del SQL (vao_waitlist_arrive, _unlock y
  _register_v2), que solo puede ejecutar la service_role. Este módulo no lee ni
  escribe las tablas directamente.

  ── BASE SIMULADA (solo pruebas locales) ──
  Con VAO_SIMULAR_BASE=1 y FUERA de Vercel Production, se usa una copia en
  memoria con las mismas reglas que el SQL (número por registro completado,
  email único por entorno). Sirve para probar el recorrido completo sin claves y
  sin escribir en Supabase. En producción esa variable se ignora.
*/

export type Utm = Partial<
  Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term", string>
>;

export type EstadoRegistro =
  | "created"
  | "email_taken"
  | "locked"
  | "visit_not_found";

export type ResultadoRegistro = { estado: EstadoRegistro; codigo: string | null };

const codigo = (n: number) => `VAO · ${n < 10000 ? String(n).padStart(4, "0") : n}`;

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
      const { data, error } = await sb.rpc("vao_waitlist_register_v2", {
        p_token_hash: hash,
        p_environment: entornoVao(),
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
      const fila = (data as {
        status: string;
        invitation_code: string | null;
        registration_position: number | string | null;
      }[] | null)?.[0];
      if (!fila) throw new Error("register: sin respuesta");
      if (fila.status === "created") {
        const posicion = Number(fila.registration_position);
        if (!Number.isSafeInteger(posicion) || posicion < 1 || fila.invitation_code !== codigo(posicion)) {
          throw new Error("register: número de registro incoherente");
        }
        return { estado: "created", codigo: fila.invitation_code };
      }
      if (["email_taken", "locked", "visit_not_found"].includes(fila.status)) {
        return { estado: fila.status as EstadoRegistro, codigo: null };
      }
      throw new Error("register: estado desconocido");
    },
  };
}

/* ── Simulada (en memoria, solo local) ────────────────────────────────────── */

type Visita = { entorno: EntornoVao; desbloqueado: boolean };
type Memoria = {
  siguiente: Record<EntornoVao, number>;
  visitas: Map<string, Visita>;
  emails: Set<string>;
};

function baseSimulada(): BaseVao {
  const g = globalThis as typeof globalThis & { __vaoMemoriaV2?: Memoria };
  const m = (g.__vaoMemoriaV2 ??= {
    siguiente: { production: 1, test: 1 }, visitas: new Map(), emails: new Set(),
  });

  return {
    async llegada(hash, entorno) {
      let v = m.visitas.get(hash);
      if (!v) {
        v = { entorno, desbloqueado: false };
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
      const entorno = entornoVao();
      if (!v || v.entorno !== entorno) return { estado: "visit_not_found", codigo: null };
      if (!v.desbloqueado) return { estado: "locked", codigo: null };
      const email = `${entorno}:${d.email.trim().toLowerCase()}`;
      if (m.emails.has(email)) return { estado: "email_taken", codigo: null };
      m.emails.add(email);
      return { estado: "created", codigo: codigo(m.siguiente[entorno]++) };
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
