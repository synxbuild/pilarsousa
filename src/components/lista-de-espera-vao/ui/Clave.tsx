"use client";

import { useEffect, useId, useRef, useState } from "react";
import { INVITACION, SOBRE } from "@/components/lista-de-espera-vao/content";
import { CampoCifrado } from "@/components/lista-de-espera-vao/ui/CampoCifrado";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { useEscritura } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  La clave del sobre. Aparece donde colgaba el hilo, cuando ya se ha soltado:
  el lacre sigue puesto (con una grieta) y solo cede con la clave.

  La comprobación es del SERVIDOR (/api/lista-de-espera-vao/clave): este
  componente no conoce la respuesta. Si falla, la consola contesta "Todavía no.
  Mira con atención." y nada más; se puede volver a intentar sin límite
  visible (el servidor solo frena ráfagas automáticas).

  Encima, pequeña, la frase de filtro del brief.

  El campo descifra cada tecla (CampoCifrado.tsx): es solo la capa que se ve;
  el valor que se envía es siempre el que se tecleó.
*/

function Eco({ texto }: { texto: string }) {
  const { escrito } = useEscritura(texto, true, 28);
  return (
    <>
      <span className="sr-only">{texto}</span>
      <span aria-hidden>{escrito}</span>
    </>
  );
}

export function Clave() {
  const { despachar, sonar } = useVao();
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [valor, setValor] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [eco, setEco] = useState<{ texto: string; n: number } | null>(null);
  const [temblor, setTemblor] = useState(0);

  /* Con teclado o ratón, el foco salta al campo. En pantallas táctiles no: abrir
     el teclado del móvil sin que la persona toque el campo empuja la página. */
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      campo.current?.focus({ preventScroll: true });
    }
  }, []);

  const fallar = (texto: string) => {
    setEco((e) => ({ texto, n: (e?.n ?? 0) + 1 }));
    setTemblor((t) => t + 1);
    sonar("clave-mal");
    campo.current?.select();
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (!valor.trim()) {
      fallar(SOBRE.claveIncorrecta);
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch("/api/lista-de-espera-vao/clave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave: valor }),
      });
      const datos = (await res.json().catch(() => ({}))) as { ok?: boolean; motivo?: string };
      if (datos.ok) {
        campo.current?.blur();
        despachar({ tipo: "clave-correcta" });
        return;
      }
      fallar(datos.motivo === "servidor" ? INVITACION.errores.envio : SOBRE.claveIncorrecta);
    } catch {
      fallar(INVITACION.errores.envio);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="vao-clave">
      <p className="vao-clave__filtro">{SOBRE.filtro}</p>
      <form className="vao-clave__form" onSubmit={enviar} data-temblor={temblor === 0 ? undefined : temblor % 2} noValidate>
        <label htmlFor={id} className="vao-clave__etiqueta">
          <span aria-hidden>› </span>
          {SOBRE.claveEtiqueta}
        </label>
        <CampoCifrado
          ref={campo}
          id={id}
          name="clave"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={20}
          aria-invalid={eco ? true : undefined}
          className="vao-clave__campo"
          disabled={enviando}
        />
        <button type="submit" className="vao-clave__boton" disabled={enviando} aria-label={SOBRE.claveBoton}>
          <span aria-hidden>↵</span>
        </button>
      </form>
      <p className="vao-clave__eco" role="status">
        {eco && <Eco key={eco.n} texto={eco.texto} />}
      </p>
    </div>
  );
}
