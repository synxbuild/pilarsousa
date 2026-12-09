import { CuentaAtras } from "@/components/lista-de-espera-vao/sections/CuentaAtras";
import { Reinicio } from "@/components/lista-de-espera-vao/sections/Reinicio";
import { Sobre } from "@/components/lista-de-espera-vao/sections/Sobre";
import { EstadoVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { Hud } from "@/components/lista-de-espera-vao/ui/Hud";
import { InterruptorSonido } from "@/components/lista-de-espera-vao/ui/InterruptorSonido";
import { LluviaVao } from "@/components/lista-de-espera-vao/ui/LluviaVao";

/*
  Lista de espera VAO — un ritual en cinco momentos, en una sola página corta.

    01 Reinicio     logo, consola y barra al 87 %          sections/Reinicio
    02 Cuenta atrás 13 · 03 y el contador                  sections/CuentaAtras
    03 El sobre     el hilo y la clave                     sections/Sobre
    04 Invitación   la tarjeta con el formulario           ui/Invitacion
    05 Confirmación 99 % y el número de invitación         ui/Invitacion + Hud

  Un solo fondo continuo (la lluvia, fija) y una línea de sistema arriba que
  acompaña todo el recorrido: no son cinco secciones sueltas sino una escena.
  Scroll nativo: nada de secuestro ni de saltos forzados.

  La página es estática; lo que depende del visitante (su llegada, la clave, el
  registro) se pide a las rutas de /api/lista-de-espera-vao desde el navegador.
*/
export default function ListaDeEsperaVaoPage() {
  return (
    <EstadoVao>
      <LluviaVao />
      <Hud />
      <main className="vao-principal">
        <Reinicio />
        <CuentaAtras />
        <Sobre />
      </main>
      <InterruptorSonido />
    </EstadoVao>
  );
}
