import { Frase } from "@/components/lista-de-espera-vao/sections/Frase";
import { PromesaDos, PromesaUno } from "@/components/lista-de-espera-vao/sections/Promesa";
import { Reinicio } from "@/components/lista-de-espera-vao/sections/Reinicio";
import { Sobre } from "@/components/lista-de-espera-vao/sections/Sobre";
import { EstadoVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { LluviaVao } from "@/components/lista-de-espera-vao/ui/LluviaVao";
import { Recorrido } from "@/components/lista-de-espera-vao/ui/Recorrido";

/*
  Lista de espera VAO — un ritual en escenas, una pantalla cada una.

    01 Reinicio     logo, consola y barra gruesa al 87 %      sections/Reinicio
    02 Frase        «Lo que viene no es una edición más.»     sections/Frase
    03 Promesa      «Hay algo que todavía no podemos…»        sections/Promesa
    04 Promesa      «Pero puedes ser de las primeras…»        sections/Promesa
    05 El sobre     el clímax: el hilo, el lacre, la apertura  sections/Sobre
       Invitación   la tarjeta con el formulario, SOLA         ui/Invitacion
       Confirmación 99 % y el número de invitación            ui/Invitacion

  Cada escena ocupa el escenario entero (una pista alta con un escenario
  `sticky` de 100svh, ver ui/Recorrido.tsx): entra, se sostiene y sale mientras
  se hace scroll, y la siguiente la releva. Es scroll NATIVO: ni se intercepta
  la rueda ni hay saltos forzados; el progreso sale de la posición de scroll.

  Detrás de todo, continua: la lluvia (que nunca se detiene; baja la cadencia
  y se oscurece en el clímax), dos luces suaves con parallax y el grano de
  película. Encima, el HUD de sistema (escena, reloj, coordenadas).

  Al tirar del hilo y abrirse el sobre, el recorrido se pliega: las escenas
  anteriores desaparecen del documento, el scroll vuelve a 0 sin salto visible
  y la invitación queda como lo único en pantalla.

  10/12/2026, a pedido de Pilar: fuera la clave del sobre (tirar del hilo ya
  basta) y fuera el contador y la fecha (de la cuenta atrás queda la frase).

  La página es estática; lo que depende del visitante (su llegada, la apertura,
  el registro) se pide a las rutas de /api/lista-de-espera-vao desde el navegador.
*/
export default function ListaDeEsperaVaoPage() {
  return (
    <EstadoVao>
      <LluviaVao />
      <main className="vao-principal">
        <Recorrido
          reinicio={<Reinicio />}
          frase={<Frase />}
          promesaUno={<PromesaUno />}
          promesaDos={<PromesaDos />}
          sobre={<Sobre />}
        />
      </main>
    </EstadoVao>
  );
}
