/*
  POST /api/lista-de-espera-vao/llegada

  Registra la llegada del visitante y le asigna su número (posición de
  llegada) la PRIMERA vez. Las siguientes devuelven el mismo: el número va
  ligado a la cookie httpOnly, no a la petición.

  NO devuelve el número: solo se muestra tras un registro confirmado.
*/
import { baseVao, type Utm } from "@/components/lista-de-espera-vao/servidor/base";
import { entornoVao } from "@/components/lista-de-espera-vao/servidor/entorno";
import {
  SIN_CACHE,
  dentroDelLimite,
  esMismoOrigen,
  guardarIdentidad,
  leerIdentidad,
  leerJson,
  texto,
} from "@/components/lista-de-espera-vao/servidor/peticion";

const CLAVES_UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

export async function POST(peticion: Request) {
  if (!esMismoOrigen(peticion)) {
    return Response.json({ ok: false }, { status: 403, headers: SIN_CACHE });
  }
  if (!dentroDelLimite(peticion, "llegada", 30)) {
    return Response.json({ ok: false }, { status: 429, headers: SIN_CACHE });
  }

  const cuerpo = (await leerJson(peticion)) ?? {};
  const utmCrudo = (cuerpo.utm ?? {}) as Record<string, unknown>;
  const utm: Utm = {};
  for (const clave of CLAVES_UTM) {
    const valor = texto(utmCrudo[clave], 150).trim();
    if (valor) utm[clave] = valor;
  }

  const identidad = await leerIdentidad();
  const base = baseVao();
  if (!base) {
    console.error("[vao] llegada: base no configurada (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)");
    return Response.json({ ok: false }, { status: 503, headers: SIN_CACHE });
  }

  try {
    const { desbloqueado } = await base.llegada(identidad.hash, entornoVao(), utm);
    await guardarIdentidad(identidad, peticion);
    return Response.json({ ok: true, desbloqueado }, { headers: SIN_CACHE });
  } catch (error) {
    /* Solo el motivo técnico; nunca datos del visitante. */
    console.error("[vao] llegada:", error instanceof Error ? error.message : error);
    return Response.json({ ok: false }, { status: 500, headers: SIN_CACHE });
  }
}
