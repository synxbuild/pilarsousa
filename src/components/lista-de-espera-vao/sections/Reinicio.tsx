"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import logo from "@/../public/diagnostico/contenido/logo/logo2.png";
import { TOQUES_LOGO } from "@/components/lista-de-espera-vao/config";
import { REINICIO } from "@/components/lista-de-espera-vao/content";
import { BarraSistema } from "@/components/lista-de-espera-vao/ui/BarraSistema";
import { useEscritura, useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTO 01 — El reinicio.

  El logo entra desenfocado y sobreexpuesto y se asienta (la entrada de
  ScrollIn/EntradaScroll de /volver-al-origen y /lista-de-espera, aquí como
  "encendido"). Cuando termina, la consola escribe la frase y la barra avanza a
  tirones hasta el 87 % y se queda quieta. Se puede hacer scroll desde el primer
  instante: nada de esto bloquea la página.

  EL LOGO ES UN BOTÓN, sin decirlo: el easter egg. Al 13.º toque (clic, tap o
  Intro/Espacio) la consola escribe "Acceso denegado. Vuelve el 13·03." y al
  rato se borra. Cada toque solo hace un parpadeo mínimo; no hay contador ni
  pista visible. Si pasan unos segundos sin tocar, la cuenta vuelve a cero.

  Logo: logo2.png (la marca "Origen", blanca sobre transparente), la variante
  elegida para esta landing.
*/

const RETARDO_CONSOLA = 900;
const REINICIO_TOQUES_MS = 4000;
const DURACION_MENSAJE_MS = 7000;

function LineaConsola({
  texto,
  activo,
  className,
  alTerminar,
}: {
  texto: string;
  activo: boolean;
  className?: string;
  alTerminar?: () => void;
}) {
  const { escrito, cabeza, terminado } = useEscritura(texto, activo);
  useEffect(() => {
    if (terminado) alTerminar?.();
  }, [terminado, alTerminar]);
  return (
    <p className={className}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden>
        <span className="vao-consola__prompt">›</span> {escrito}
        {cabeza && <span className="vao-consola__cabeza">{cabeza}</span>}
        <span className="vao-consola__cursor" data-quieto={terminado ? "true" : "false"} />
      </span>
    </p>
  );
}

export function Reinicio() {
  const reducido = useMovimientoReducido();
  const [consolaActiva, setConsolaActiva] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const alTerminarConsola = useCallback(() => setTerminado(true), []);
  const [mensaje, setMensaje] = useState(0); // >0 = mostrando el easter egg (clave de remonte)
  const [latido, setLatido] = useState(0);
  const toques = useRef(0);
  const ultimoToque = useRef(0);

  useEffect(() => {
    const id = window.setTimeout(() => setConsolaActiva(true), reducido ? 0 : RETARDO_CONSOLA);
    return () => window.clearTimeout(id);
  }, [reducido]);

  useEffect(() => {
    if (!mensaje) return;
    const id = window.setTimeout(() => setMensaje(0), DURACION_MENSAJE_MS);
    return () => window.clearTimeout(id);
  }, [mensaje]);

  const alTocarLogo = () => {
    const ahora = Date.now();
    if (ahora - ultimoToque.current > REINICIO_TOQUES_MS) toques.current = 0;
    ultimoToque.current = ahora;
    toques.current += 1;
    setLatido((n) => n + 1);
    if (toques.current >= TOQUES_LOGO) {
      toques.current = 0;
      setMensaje(ahora);
    }
  };

  return (
    <section className="vao-momento vao-reinicio" aria-labelledby="vao-titulo">
      <h1 id="vao-titulo" className="sr-only">
        Volver al Origen
      </h1>

      <button
        type="button"
        onClick={alTocarLogo}
        className="vao-logo"
        aria-label="Volver al Origen"
      >
        <Image
          key={latido}
          src={logo}
          alt=""
          priority
          sizes="(max-width: 640px) 64vw, 30rem"
          className="vao-logo__img"
          data-latido={latido > 0 ? "true" : "false"}
        />
      </button>

      <div className="vao-consola">
        <LineaConsola
          texto={REINICIO.consola}
          activo={consolaActiva}
          alTerminar={alTerminarConsola}
          className="vao-consola__linea"
        />
        {/* role=status: el mensaje escondido se anuncia una vez, cuando aparece. */}
        <div role="status" className="vao-consola__eco">
          {mensaje > 0 && (
            <LineaConsola
              key={mensaje}
              texto={REINICIO.accesoDenegado}
              activo
              className="vao-consola__linea vao-consola__linea--denegado"
            />
          )}
        </div>
      </div>

      <BarraSistema modo="carga" arrancar={terminado} variante="grande" className="vao-reinicio__barra" />

      {/* Indicación de bajar: aparece cuando la barra se detiene. Decorativa
          para lectores de pantalla (el contenido sigue en el orden natural). */}
      <div className="vao-reinicio__bajar" aria-hidden>
        <span className="vao-reinicio__bajar-texto">{REINICIO.bajar}</span>
        <span className="vao-reinicio__bajar-linea" />
      </div>
    </section>
  );
}
