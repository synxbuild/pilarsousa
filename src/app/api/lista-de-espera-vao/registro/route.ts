/*
  POST /api/lista-de-espera-vao/registro
  { nombre, email, whatsapp, porQueAhora, web }   (web = trampa para bots)

  Vuelve a validar todo con las mismas reglas que el navegador y guarda el
  registro con vao_waitlist_register_v2. La base asigna el número al guardar
  cada registro, por orden de inscripción; el navegador no puede proponer uno.

  Después de responder, si el registro es nuevo y es el de producción, lo manda
  a GoHighLevel (lib/ghl.ts): contacto, etiqueta `lista-espera-vao` y una nota
  con el número de invitación y la respuesta a «¿Por qué ahora?». Supabase es
  la fuente de verdad: si GHL falla, el registro ya está guardado y el fallo
  queda en el log de Vercel con el email, para reenviarlo.

  Respuestas:
    200 { ok: true, codigo }            registro nuevo guardado en la base
    409 { ok: false, motivo: "email" }  ese email ya está en la lista
    400 { ok: false, motivo: "datos", campos }
    403 { ok: false, motivo: "bloqueado" }   no abrió el sobre
    429 / 500 / 503 { ok: false, motivo: "servidor" }
*/
import { createHash } from "node:crypto";
import { after } from "next/server";
import { guardarContactoGhl, usaApiGhl } from "@/lib/ghl";
import { registrarLead, type Atribucion } from "@/lib/sierra";
import { atribucionDeJson } from "@/lib/sierra-atribucion";
import { LEAD_SOURCE } from "@/components/lista-de-espera-vao/config";
import { baseVao } from "@/components/lista-de-espera-vao/servidor/base";
import { entornoVao } from "@/components/lista-de-espera-vao/servidor/entorno";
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
        enviarAGhl(datos, codigo);
        enviarASierra(datos, atribucionDeJson(cuerpo));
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

/* Solo el contador real va al CRM: local y previews escriben en 'test' y no
   deben llenar la subcuenta de Pilar de pruebas. Corre después de responder,
   así la persona no espera a GHL para ver su número. */
function enviarAGhl(datos: DatosInvitacion, codigo: string | null) {
  if (entornoVao() !== "production" || !usaApiGhl(LEAD_SOURCE)) return;
  after(async () => {
    const resultado = await guardarContactoGhl({
      nombre: datos.nombre,
      email: datos.email,
      telefono: datos.whatsapp,
      source: LEAD_SOURCE,
      nota: `Lista de espera VAO${codigo ? ` · Invitación ${codigo}` : ""}\n\n¿Por qué ahora?\n${datos.porQueAhora}`,
    });
    if (!resultado.ok) console.error(`[vao] ghl: ${resultado.motivo} · ${datos.email}`);
  });
}

/* El lead al panel de Sierra, con la ruta y los UTM que manda el navegador
   (leerAtribucion). Mismo criterio que GHL: solo producción, para que local y
   previews no inflen los registros del lanzamiento, y después de responder.
   registrarLead nunca lanza y corta a los 4 s. El id sale del email —único en
   la lista— con forma de UUID, para que un reintento no cuente dos veces. */
function idSierra(email: string): string {
  const h = createHash("sha256").update(`vao:${email.toLowerCase()}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

function enviarASierra(datos: DatosInvitacion, atribucion: Atribucion) {
  if (entornoVao() !== "production") return;
  after(() =>
    registrarLead({
      id: idSierra(datos.email),
      email: datos.email,
      name: datos.nombre,
      phone: datos.whatsapp,
      ...atribucion,
    }),
  );
}
