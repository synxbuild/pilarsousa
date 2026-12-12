"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { PROGRESO_FINAL, PROGRESO_INICIAL } from "@/components/lista-de-espera-vao/config";
import { crearContexto, tocar, type TipoSonido } from "@/components/lista-de-espera-vao/ui/sonido";

/*
  Estado compartido del ritual.

  ── MODELO DE ESTADOS EXPLÍCITO ──

    sellado ──(hilo suelto)──▶ abriendo ──(animación terminada)──▶ invitacion
       ──(registro confirmado)──▶ registrado

  Hasta el 10/12/2026 había un paso «clave» entre el hilo y la apertura. Pilar
  lo quitó por fricción: tirar del hilo ya es suficiente.

  Cada transición solo vale desde su estado de origen: un toque repetido, una
  animación interrumpida o una respuesta tardía no pueden saltar un paso ni
  volver atrás. Los estados finos del hilo (tirando, soltado a medias) y del
  formulario (enviando, error) viven en sus componentes, porque no le importan
  a nadie más.

  Además guarda el progreso del "sistema" (87 % → 99 %), el número de
  invitación y el sonido, que comparten secciones distintas de la página.
*/

export type FaseVao = "sellado" | "abriendo" | "invitacion" | "registrado";

/* nombre y porQueAhora solo viven aquí, en el navegador, para la confirmación
   (saludo y eco de su respuesta). No se envían a ningún sitio: el servidor ya
   los recibió por el formulario. */
type Estado = { fase: FaseVao; codigo: string | null; nombre: string; porQueAhora: string };

type Accion =
  | { tipo: "hilo-suelto" }
  | { tipo: "apertura-terminada" }
  | { tipo: "registrado"; codigo: string; nombre: string; porQueAhora: string };

function reductor(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case "hilo-suelto":
      return estado.fase === "sellado" ? { ...estado, fase: "abriendo" } : estado;
    case "apertura-terminada":
      return estado.fase === "abriendo" ? { ...estado, fase: "invitacion" } : estado;
    case "registrado":
      return estado.fase === "invitacion"
        ? { fase: "registrado", codigo: accion.codigo, nombre: accion.nombre, porQueAhora: accion.porQueAhora }
        : estado;
  }
}

type Contexto = {
  fase: FaseVao;
  codigo: string | null;
  nombre: string;
  porQueAhora: string;
  progreso: number;
  despachar: (accion: Accion) => void;
  sonidoActivo: boolean;
  alternarSonido: () => void;
  sonar: (tipo: TipoSonido) => void;
};

const Ctx = createContext<Contexto | null>(null);

export function useVao(): Contexto {
  const valor = useContext(Ctx);
  if (!valor) throw new Error("useVao fuera de <EstadoVao>");
  return valor;
}

/* Llegada: se registra una vez al entrar.

   navigator.locks serializa la petición entre pestañas del mismo navegador: si
   se abren dos a la vez sin cookie, la segunda espera a que la primera la
   reciba y llega ya identificada, en vez de crear otra visita. Donde no existe
   (navegadores antiguos) se pide igual; el peor caso es una visita adicional,
   sin consumir ningún número de invitación. */
function registrarLlegada() {
  const parametros = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const clave of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const valor = parametros.get(clave);
    if (valor) utm[clave] = valor.slice(0, 150);
  }
  const pedir = () =>
    fetch("/api/lista-de-espera-vao/llegada", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ utm }),
      keepalive: true,
    }).catch(() => undefined);

  if ("locks" in navigator && navigator.locks) {
    void navigator.locks.request("vao-llegada", pedir);
  } else {
    void pedir();
  }
}

export function EstadoVao({ children }: { children: React.ReactNode }) {
  const [estado, despachar] = useReducer(reductor, { fase: "sellado", codigo: null, nombre: "", porQueAhora: "" });
  const [sonidoActivo, setSonidoActivo] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  /* Cada entrada empieza arriba, también al recargar o volver con Atrás.
     Se restaura la preferencia al salir para no afectar a otras landings. */
  useLayoutEffect(() => {
    const restauracionAnterior = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const volverAlInicio = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    volverAlInicio();
    const cuadro = window.requestAnimationFrame(volverAlInicio);
    window.addEventListener("pageshow", volverAlInicio);
    return () => {
      window.cancelAnimationFrame(cuadro);
      window.removeEventListener("pageshow", volverAlInicio);
      window.history.scrollRestoration = restauracionAnterior;
    };
  }, []);

  useEffect(() => {
    registrarLlegada();
  }, []);

  /* El ref es la fuente de verdad para `sonar`, que se llama desde bucles de
     animación y no debe cambiar de identidad cada vez que cambia el estado. */
  const sonidoRef = useRef(false);

  const alternarSonido = useCallback(() => {
    const siguiente = !sonidoRef.current;
    sonidoRef.current = siguiente;
    if (siguiente) {
      audio.current ??= crearContexto();
      void audio.current?.resume();
    } else {
      void audio.current?.suspend();
    }
    setSonidoActivo(siguiente);
  }, []);

  const sonar = useCallback((tipo: TipoSonido) => {
    if (!sonidoRef.current || !audio.current) return;
    try {
      tocar(audio.current, tipo);
    } catch {
      /* el sonido nunca puede romper el ritual */
    }
  }, []);

  const valor = useMemo<Contexto>(
    () => ({
      fase: estado.fase,
      codigo: estado.codigo,
      nombre: estado.nombre,
      porQueAhora: estado.porQueAhora,
      progreso: estado.fase === "registrado" ? PROGRESO_FINAL : PROGRESO_INICIAL,
      despachar,
      sonidoActivo,
      alternarSonido,
      sonar,
    }),
    [estado, sonidoActivo, alternarSonido, sonar],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
