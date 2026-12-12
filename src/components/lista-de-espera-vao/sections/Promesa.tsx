import { SOBRE } from "@/components/lista-de-espera-vao/content";
import { Palabras } from "@/components/lista-de-espera-vao/ui/Palabras";

/*
  ESCENAS 03 y 04 — La promesa, en dos tiempos.

  El titular del sobre («Hay algo que todavía no podemos contarte. / Pero
  puedes ser de las primeras personas en recibirlo.») se parte en dos escenas
  de pantalla completa: primero lo que no se puede contar, después la
  invitación. El texto es el aprobado, sin tocar (content.ts).
*/
export function PromesaUno() {
  return (
    <section className="vao-gran vao-gran--promesa-uno" aria-labelledby="vao-promesa-uno">
      <h2 id="vao-promesa-uno" className="vao-gran__texto">
        <Palabras texto={SOBRE.texto[0]} oro="todavía no" />
      </h2>
    </section>
  );
}

export function PromesaDos() {
  return (
    <section className="vao-gran vao-gran--promesa-dos">
      <p className="vao-gran__texto">
        <Palabras texto={SOBRE.texto[1]} oro="primeras personas" />
      </p>
    </section>
  );
}
