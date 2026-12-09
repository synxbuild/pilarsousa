/*
  POST /api/lista-de-espera-vao/registro
  { nombre, email, whatsapp, porQueAhora, web }   (web = trampa para bots)

  Vuelve a validar todo con las mismas reglas que el navegador y guarda el
  registro con vao_waitlist_register. El número de invitación sale de la base
  (la posición de LLEGADA del visitante); el navegador no puede proponer uno.

  Respuestas:
    200 { ok: true, codigo }            registrado (o ya lo estaba: mismo número)
    409 { ok: false, motivo: "email" }  ese email ya está en la lista
    400 { ok: false, motivo: "datos", campos }
    403 { ok: false, motivo: "bloqueado" }   no abrió el sobre
    429 / 500 / 503 { ok: false, motivo: "servidor" }
*/
import { baseVao } from "@/components/lista-de-espera-vao/servidor/base";
import {
  SIN_CACHE,
  dentroDelLimite,
  esMismoOrigen,
  leerIdentidad,
  leerJson,
  texto,
} from "@/components/lista-de-espera-vao/servidor/peticion";
import {
  LIMITES,
  validarInvitacion,
  type DatosInvitacion,
} from "@/components/lista-de-espera-vao/validacion";

const responder = (cuerpo: object, status = 200) =>
  Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function POST(peticion: Request) {
  if (!esMismoOrigen(peticion)) return responder({ ok: false, motivo: "servidor" }, 403);
  if (!dentroDelLimite(peticion, "registro", 10)) {
    return responder({ ok: false, motivo: "servidor" }, 429);
  }

  const cuerpo = await leerJson(peticion);
  if (!cuerpo) return responder({ ok: false, motivo: "datos", campos: [] }, 400);

  /* Trampa: un campo invisible que una persona nunca rellena. */
  if (texto(cuerpo.web, 200).trim() !== "") {
    return responder({ ok: false, motivo: "datos", campos: [] }, 400);
  }

  const datos: DatosInvitacion = {
    nombre: texto(cuerpo.nombre, LIMITES.nombre + 50).trim(),
    email: texto(cuerpo.email, LIMITES.email + 50).trim(),
    whatsapp: texto(cuerpo.whatsapp, 20).trim(),
    porQueAhora: texto(cuerpo.porQueAhora, LIMITES.porQueAhora + 50).trim(),
  };
  const invalidos = validarInvitacion(datos);
  if (invalidos.length > 0) {
    return responder({ ok: false, motivo: "datos", campos: invalidos }, 400);
  }

  const base = baseVao();
  if (!base) {
    console.error("[vao] registro: base no configurada");
    return responder({ ok: false, motivo: "servidor" }, 503);
  }

  try {
    const identidad = await leerIdentidad();
    if (identidad.nueva) return responder({ ok: false, motivo: "bloqueado" }, 403);

    const { estado, codigo } = await base.registrar(identidad.hash, datos);
    switch (estado) {
      case "created":
      case "already_registered":
        return responder({ ok: true, codigo });
      case "email_taken":
        return responder({ ok: false, motivo: "email" }, 409);
      case "locked":
      case "visit_not_found":
        return responder({ ok: false, motivo: "bloqueado" }, 403);
    }
    return responder({ ok: false, motivo: "servidor" }, 500);
  } catch (error) {
    console.error("[vao] registro:", error instanceof Error ? error.message : error);
    return responder({ ok: false, motivo: "servidor" }, 500);
  }
}
