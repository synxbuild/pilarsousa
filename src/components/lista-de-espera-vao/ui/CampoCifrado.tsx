"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  EL CAMPO DE LA CLAVE, CIFRADO.

  Cada tecla se "descifra": la letra nueva aparece unos instantes como símbolos
  que cambian (# → 7 → ｻ → % → 1) y se resuelve en la de verdad. Al enfocar el
  campo, la terminal "se activa": lo ya escrito se revuelve y se recompone de
  izquierda a derecha, o, si está vacío, cruza una ráfaga de símbolos, con un
  parpadeo dorado detrás.

  ── EL CAMPO SIGUE SIENDO EL CAMPO ──
  El <input> nativo no se toca: valor real, foco, cursor, selección, pegar,
  borrar, teclado del móvil y lector de pantalla siguen siendo suyos. Solo su
  TEXTO se vuelve transparente, y encima se pinta una capa decorativa
  (aria-hidden, sin eventos de puntero) con las mismas letras en las mismas
  posiciones. El cifrado nunca pasa por el valor: lo que se envía es siempre
  lo que se tecleó.

  · Mismas posiciones: la fuente es monoespaciada y cada carácter de la capa
    ocupa una celda fija (1ch + el espaciado), así que un símbolo o un kana más
    ancho nunca empuja a los demás.
  · Solo se anima lo NUEVO: al cambiar el valor se compara con el anterior
    (prefijo y sufijo comunes) y solo las letras insertadas se descifran, cada
    una con su propio reloj. Escribir deprisa no encola nada; pegar la clave
    entera la descifra en cascada.
  · Un solo bucle requestAnimationFrame, que escribe directamente en el DOM
    (nada de re-renderizar React a 30 cambios por segundo) y que además sigue
    el desplazamiento interno del campo cuando el texto no cabe.
  · Con prefers-reduced-motion no hay capa: el campo se ve tal cual.
  · La capa solo oculta el texto del campo cuando ya está montada y
    funcionando (data-cifrado): si algo fallara, el campo se vería normal.
*/

const CIFRAS = "0123456789";
const SIMBOLOS = "#%&$@*+=<>/\\|?!";
/* Kana de ancho medio (los de la lluvia de Matrix): caben en la celda. */
const KANA = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const azar = (s: string) => s[Math.floor(Math.random() * s.length)];
/* Sobre todo cifras y símbolos; algún kana de vez en cuando. */
const glifo = () => {
  const r = Math.random();
  return azar(r < 0.45 ? CIFRAS : r < 0.82 ? SIMBOLOS : KANA);
};

const CAMBIO_MS = 34; // cada cuánto cambia un símbolo mientras se descifra
const TECLA_MS = 170; // lo que tarda en descifrarse una letra nueva…
const TECLA_VARIA_MS = 60; // …más un poco al azar, para que no sean todas iguales
const PEGADO_PASO_MS = 38; // al pegar, cada letra empieza a resolverse algo después
const ACTIVA_MS = 400; // la activación al enfocar
const RAFAGA = 7; // símbolos de la ráfaga si el campo está vacío

type Letra = {
  real: string; // "" en los símbolos de la ráfaga (desaparecen al resolverse)
  hasta: number; // instante en que se resuelve
  cambio: number; // último cambio de símbolo
  el: HTMLSpanElement;
};

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value"> & { value: string };

export const CampoCifrado = forwardRef<HTMLInputElement, Props>(function CampoCifrado(
  { value, onFocus, onBlur, className, ...resto },
  ref,
) {
  const reducido = useMovimientoReducido();
  const campo = useRef<HTMLInputElement>(null);
  const pista = useRef<HTMLSpanElement>(null);
  const envoltura = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => campo.current as HTMLInputElement);

  const letras = useRef<Letra[]>([]);
  const anterior = useRef("");
  const raf = useRef(0);
  const enfocado = useRef(false);
  const desplazado = useRef(0);
  const finActiva = useRef(0);
  const [activa, setActiva] = useState(false); // la capa está montada y manda

  /* ── El bucle: cambia los símbolos, resuelve las letras, sigue el scroll ── */
  const pintar = useCallback(() => {
    raf.current = 0;
    const ahora = performance.now();
    let pendientes = false;
    const quedan: Letra[] = [];
    for (const l of letras.current) {
      if (ahora < l.hasta) {
        pendientes = true;
        if (ahora - l.cambio >= CAMBIO_MS) {
          l.cambio = ahora;
          l.el.textContent = glifo();
          l.el.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2);
          if (l.el.dataset.estado !== "cifra") l.el.dataset.estado = "cifra";
        }
        quedan.push(l);
      } else if (l.real === "") {
        l.el.remove(); // símbolo de la ráfaga: se va
      } else {
        if (l.el.dataset.estado !== "real") {
          l.el.dataset.estado = "real";
          l.el.textContent = l.real;
          l.el.style.opacity = "";
        }
        quedan.push(l);
      }
    }
    letras.current = quedan;

    const input = campo.current;
    if (input && pista.current && input.scrollLeft !== desplazado.current) {
      desplazado.current = input.scrollLeft;
      pista.current.style.transform = `translateX(${-input.scrollLeft}px)`;
    }
    if (envoltura.current && finActiva.current && ahora >= finActiva.current) {
      finActiva.current = 0;
      delete envoltura.current.dataset.activando;
    }
    if (pendientes || enfocado.current || finActiva.current) raf.current = requestAnimationFrame(pintar);
  }, []);

  const despertar = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(pintar);
  }, [pintar]);

  const nuevaLetra = (real: string, hasta: number, fantasma = false): Letra => {
    const el = document.createElement("span");
    el.className = "vao-clave__letra";
    if (fantasma) el.dataset.fantasma = "";
    el.dataset.estado = "real";
    el.textContent = real;
    return { real, hasta, cambio: 0, el };
  };

  /* La capa se monta una vez (sin movimiento reducido) con lo que ya hubiera. */
  useLayoutEffect(() => {
    if (reducido) {
      setActiva(false);
      return;
    }
    const capa = pista.current;
    if (!capa) return;
    capa.replaceChildren();
    letras.current = Array.from(anterior.current, (c) => nuevaLetra(c, 0));
    letras.current.forEach((l) => capa.append(l.el));
    setActiva(true);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [reducido]);

  /* ── Cada cambio del valor: solo se descifra lo insertado ── */
  useLayoutEffect(() => {
    const antes = anterior.current;
    anterior.current = value;
    const capa = pista.current;
    if (reducido || !capa || antes === value) return;

    /* Fuera la ráfaga si se empieza a escribir. */
    letras.current = letras.current.filter((l) => {
      if (l.real !== "") return true;
      l.el.remove();
      return false;
    });

    let p = 0;
    while (p < antes.length && p < value.length && antes[p] === value[p]) p++;
    let s = 0;
    while (s < antes.length - p && s < value.length - p && antes[antes.length - 1 - s] === value[value.length - 1 - s]) s++;
    const borradas = antes.length - p - s;
    const insertadas = value.slice(p, value.length - s);

    letras.current.splice(p, borradas).forEach((l) => l.el.remove());
    const ahora = performance.now();
    const nuevas = Array.from(insertadas, (c, i) =>
      nuevaLetra(c, ahora + TECLA_MS + Math.random() * TECLA_VARIA_MS + (insertadas.length > 1 ? i * PEGADO_PASO_MS : 0)),
    );
    const siguiente = letras.current[p]?.el ?? null;
    nuevas.forEach((l) => capa.insertBefore(l.el, siguiente));
    letras.current.splice(p, 0, ...nuevas);
    if (nuevas.length) despertar();
  }, [value, reducido, despertar]);

  /* ── La activación al enfocar ── */
  const activar = () => {
    const capa = pista.current;
    const caja = envoltura.current;
    if (reducido || !capa || !caja) return;
    const ahora = performance.now();
    /* Lo escrito se revuelve y se recompone de izquierda a derecha… */
    const escritas = letras.current.filter((l) => l.real !== "");
    letras.current.filter((l) => l.real === "").forEach((l) => l.el.remove());
    letras.current = escritas;
    const paso = escritas.length > 1 ? (ACTIVA_MS - 180) / (escritas.length - 1) : 0;
    escritas.forEach((l, i) => (l.hasta = Math.max(l.hasta, ahora + 140 + i * Math.min(40, paso))));
    /* …o, si está vacío, cruza una ráfaga que se desvanece. */
    if (!escritas.length) {
      for (let i = 0; i < RAFAGA; i++) {
        const l = nuevaLetra("", ahora + 90 + i * ((ACTIVA_MS - 90) / RAFAGA), true);
        capa.append(l.el);
        letras.current.push(l);
      }
    }
    /* El parpadeo dorado (CSS): se reinicia aunque se enfoque varias veces. */
    delete caja.dataset.activando;
    void caja.offsetWidth;
    caja.dataset.activando = "";
    finActiva.current = ahora + ACTIVA_MS + 60;
    despertar();
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <span ref={envoltura} className="vao-clave__entrada" data-cifrado={activa ? "" : undefined}>
      <input
        ref={campo}
        {...resto}
        value={value}
        className={className}
        onFocus={(e) => {
          enfocado.current = true;
          activar();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          enfocado.current = false;
          despertar(); // un último cuadro: el campo puede volver al principio
          onBlur?.(e);
        }}
      />
      <span className="vao-clave__capa" aria-hidden>
        <span ref={pista} className="vao-clave__pista" />
      </span>
    </span>
  );
});
