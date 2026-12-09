/*
  POST /api/lista-de-espera-vao/clave   { clave: string }

  Comprueba la clave del sobre en el servidor y, si es correcta, deja anotado
  en la base que este visitante abrió el sobre. El registro lo exige: sin este
  paso, /registro responde que está bloqueado aunque alguien salte la interfaz.

  Respuesta: { ok: true } o { ok: false }. Nunca la solución.
*/
import { baseVao } from "@/components/lista-de-espera-vao/servidor/base";
import { claveCorrecta } from "@/components/lista-de-espera-vao/servidor/clave";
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

export async function POST(peticion: Request) {
  if (!esMismoOrigen(peticion)) {
    return Response.json({ ok: false }, { status: 403, headers: SIN_CACHE });
  }
  if (!dentroDelLimite(peticion, "clave", 20)) {
    return Response.json({ ok: false, motivo: "limite" }, { status: 429, headers: SIN_CACHE });
  }

  const cuerpo = await leerJson(peticion);
  if (!cuerpo) return Response.json({ ok: false }, { status: 400, headers: SIN_CACHE });

  if (!claveCorrecta(texto(cuerpo.clave, 41))) {
    return Response.json({ ok: false }, { headers: SIN_CACHE });
  }

  const base = baseVao();
  if (!base) {
    console.error("[vao] clave: base no configurada");
    return Response.json({ ok: false, motivo: "servidor" }, { status: 503, headers: SIN_CACHE });
  }

  try {
    const identidad = await leerIdentidad();
    /* Si la llegada no se registró (red caída al entrar, cookie bloqueada…),
       se registra ahora: abrir el sobre nunca depende de esa primera petición. */
    if (identidad.nueva || !(await base.desbloquear(identidad.hash))) {
      await base.llegada(identidad.hash, entornoVao(), {});
      await base.desbloquear(identidad.hash);
    }
    await guardarIdentidad(identidad, peticion);
    return Response.json({ ok: true }, { headers: SIN_CACHE });
  } catch (error) {
    console.error("[vao] clave:", error instanceof Error ? error.message : error);
    return Response.json({ ok: false, motivo: "servidor" }, { status: 500, headers: SIN_CACHE });
  }
}
