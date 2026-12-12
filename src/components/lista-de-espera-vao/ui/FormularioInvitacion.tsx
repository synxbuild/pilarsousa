"use client";

import { useId, useRef, useState } from "react";
import PhoneInput from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import es from "react-phone-number-input/locale/es";
import "react-phone-number-input/style.css";
import { LEAD_SOURCE } from "@/components/lista-de-espera-vao/config";
import { INVITACION } from "@/components/lista-de-espera-vao/content";
import { avisoPrivacidadVisible } from "@/lib/legal";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { abrirSobre } from "@/components/lista-de-espera-vao/ui/apertura";
import { leerAtribucion, recordarPersona } from "@/components/sierra-tracking";
import {
  CAMPOS,
  LIMITES,
  validarCampo,
  type CampoInvitacion,
  type DatosInvitacion,
} from "@/components/lista-de-espera-vao/validacion";

/*
  El formulario, DENTRO de la invitación.

  · Valida al salir de cada campo y al enviar, con las mismas reglas que el
    servidor (validacion.ts). Al enviar con errores, el foco va al primero.
  · WhatsApp con prefijo de país: react-phone-number-input (el mismo que usan
    las otras landings), en español, con España (+34) preseleccionada.
    El selector es el nativo del sistema: en móvil abre la rueda o
    la lista del propio teléfono, que es lo más cómodo y accesible, y en
    ordenador se busca tecleando el nombre. Se guarda en formato internacional
    (+34600000000).
  · Un solo envío a la vez: el botón se bloquea y se ignoran los clics
    repetidos. Además la base no admite dos registros del mismo navegador.
  · El éxito SOLO llega con la confirmación del servidor. Si falla, los datos
    se quedan escritos y se puede reintentar.
  · Campo trampa (`web`) fuera de la vista para bots.
*/

type Estado = "listo" | "enviando";

const VACIO: DatosInvitacion = { nombre: "", email: "", whatsapp: "", porQueAhora: "" };

export function FormularioInvitacion() {
  const { despachar, sonar } = useVao();
  const base = useId();
  const ids = Object.fromEntries(CAMPOS.map((c) => [c, `${base}-${c}`])) as Record<CampoInvitacion, string>;

  const [datos, setDatos] = useState<DatosInvitacion>(VACIO);
  const [errores, setErrores] = useState<Partial<Record<CampoInvitacion, boolean>>>({});
  const [estado, setEstado] = useState<Estado>("listo");
  const [aviso, setAviso] = useState<string | null>(null);
  const trampa = useRef<HTMLInputElement>(null);
  const formulario = useRef<HTMLFormElement>(null);

  const cambiar = (campo: CampoInvitacion, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    /* Al corregir el email, el aviso de "ya está en la lista" deja de valer. */
    if (campo === "email" && aviso === INVITACION.emailRepetido) {
      setAviso(null);
      setErrores((e) => ({ ...e, email: false }));
      return;
    }
    if (errores[campo] && validarCampo(campo, valor)) {
      setErrores((e) => ({ ...e, [campo]: false }));
    }
  };

  const revisar = (campo: CampoInvitacion) => {
    if (!datos[campo]) return; // no se marca un campo vacío solo por pasar por él
    setErrores((e) => ({ ...e, [campo]: !validarCampo(campo, datos[campo]) }));
  };

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (estado === "enviando") return;

    const nuevos = Object.fromEntries(CAMPOS.map((c) => [c, !validarCampo(c, datos[c])])) as Record<
      CampoInvitacion,
      boolean
    >;
    setErrores(nuevos);
    const primero = CAMPOS.find((c) => nuevos[c]);
    if (primero) {
      const el = formulario.current?.querySelector<HTMLElement>(`#${CSS.escape(ids[primero])}`);
      el?.focus();
      return;
    }

    setEstado("enviando");
    setAviso(null);
    try {
      /* La marca de sobre abierto se pidió al soltar el hilo; si falló, va ahora. */
      await abrirSobre();
      const res = await fetch("/api/lista-de-espera-vao/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...datos,
          web: trampa.current?.value ?? "",
          // Ruta y UTM para el panel de Sierra: no van a GHL ni a la base.
          ...leerAtribucion(),
        }),
      });
      const r = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        codigo?: string;
        motivo?: string;
        campos?: CampoInvitacion[];
      };
      if (r.ok && r.codigo) {
        /* El mismo evento que las otras landings: GTM lo convierte en el
           Lead de Meta (con los datos para la coincidencia avanzada). */
        const [nombre = "", ...apellidos] = datos.nombre.trim().split(/\s+/);
        window.dataLayer?.push({
          event: "lead_registered",
          lead_source: LEAD_SOURCE,
          user_data: {
            email_address: datos.email.trim().toLowerCase(),
            phone_number: datos.whatsapp.replace(/[^\d+]/g, ""),
            address: {
              first_name: nombre.toLowerCase(),
              ...(apellidos.length ? { last_name: apellidos.join(" ").toLowerCase() } : {}),
            },
          },
        });
        // Sierra: recuerda a la persona para atribuirle sus clics posteriores.
        recordarPersona(datos.email);
        sonar("exito");
        despachar({ tipo: "registrado", codigo: r.codigo, nombre: datos.nombre, porQueAhora: datos.porQueAhora });
        return;
      }
      if (r.motivo === "email") {
        setErrores((e) => ({ ...e, email: true }));
        setAviso(INVITACION.emailRepetido);
      } else if (r.motivo === "datos" && r.campos?.length) {
        setErrores(Object.fromEntries(r.campos.map((c) => [c, true])));
      } else {
        setAviso(INVITACION.errores.envio);
      }
    } catch {
      setAviso(INVITACION.errores.envio);
    }
    setEstado("listo");
  };

  const error = (campo: CampoInvitacion) =>
    errores[campo] ? (
      <p id={`${ids[campo]}-error`} className="vao-campo__error">
        {campo === "email" && aviso === INVITACION.emailRepetido
          ? INVITACION.emailRepetido
          : INVITACION.errores[campo]}
      </p>
    ) : null;

  const atributos = (campo: CampoInvitacion) => ({
    id: ids[campo],
    "aria-invalid": errores[campo] || undefined,
    "aria-describedby": errores[campo] ? `${ids[campo]}-error` : undefined,
  });

  const enviando = estado === "enviando";

  return (
    <form ref={formulario} className="vao-formulario" onSubmit={enviar} noValidate aria-busy={enviando}>
      <div className="vao-campo">
        <label htmlFor={ids.nombre} className="vao-campo__etiqueta">
          {INVITACION.campos.nombre}
        </label>
        <input
          {...atributos("nombre")}
          name="nombre"
          autoComplete="name"
          maxLength={LIMITES.nombre}
          value={datos.nombre}
          onChange={(e) => cambiar("nombre", e.target.value)}
          onBlur={() => revisar("nombre")}
          className="vao-campo__control"
        />
        {error("nombre")}
      </div>

      <div className="vao-campo">
        <label htmlFor={ids.email} className="vao-campo__etiqueta">
          {INVITACION.campos.email}
        </label>
        <input
          {...atributos("email")}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={LIMITES.email}
          value={datos.email}
          onChange={(e) => cambiar("email", e.target.value)}
          onBlur={() => revisar("email")}
          className="vao-campo__control"
        />
        {error("email")}
      </div>

      <div className="vao-campo">
        <label htmlFor={ids.whatsapp} className="vao-campo__etiqueta">
          {INVITACION.campos.whatsapp}
        </label>
        <PhoneInput
          {...atributos("whatsapp")}
          international
          countryCallingCodeEditable={false}
          defaultCountry="ES"
          labels={es}
          flags={flags}
          autoComplete="tel"
          value={datos.whatsapp}
          onChange={(v) => cambiar("whatsapp", v ?? "")}
          onBlur={() => revisar("whatsapp")}
          className="vao-telefono"
          numberInputProps={{ className: "vao-campo__control vao-telefono__numero" }}
        />
        {error("whatsapp")}
      </div>

      <div className="vao-campo">
        <label htmlFor={ids.porQueAhora} className="vao-campo__etiqueta">
          {INVITACION.campos.porQueAhora}
        </label>
        <textarea
          {...atributos("porQueAhora")}
          name="porQueAhora"
          rows={3}
          maxLength={LIMITES.porQueAhora}
          value={datos.porQueAhora}
          onChange={(e) => cambiar("porQueAhora", e.target.value)}
          onBlur={() => revisar("porQueAhora")}
          className="vao-campo__control vao-campo__control--area"
        />
        {error("porQueAhora")}
      </div>

      {/* Trampa: invisible y fuera del orden de tabulación. */}
      <div className="vao-trampa" aria-hidden>
        <label>
          Web
          <input ref={trampa} name="web" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button type="submit" className="vao-aceptar" disabled={enviando} data-enviando={enviando ? "true" : "false"}>
        <span className="vao-aceptar__texto">{INVITACION.boton}</span>
        <span className="vao-aceptar__carga" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        {enviando && <span className="sr-only">{INVITACION.enviandoSr}</span>}
      </button>

      {/* El aviso legal, solo cuando /privacidad esté completa (src/lib/legal.ts).
          Se abre en otra pestaña: aquí, salir de la página haría empezar de
          nuevo el ritual (el hilo, la apertura…). */}
      {avisoPrivacidadVisible() && (
        <p className="vao-formulario__legal">
          {INVITACION.privacidad.antes}
          <a href="/privacidad" target="_blank" rel="noopener">
            {INVITACION.privacidad.enlace}
          </a>
          {INVITACION.privacidad.despues}
        </p>
      )}

      <p className="vao-formulario__aviso" role="alert">
        {aviso && aviso !== INVITACION.emailRepetido ? aviso : ""}
      </p>
    </form>
  );
}
