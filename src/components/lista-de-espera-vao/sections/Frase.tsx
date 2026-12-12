import { FRASE } from "@/components/lista-de-espera-vao/content";
import { Palabras } from "@/components/lista-de-espera-vao/ui/Palabras";

/*
  ESCENA 02 — La frase.

  Hasta el 10/12/2026 aquí iba la cuenta atrás. Pilar la quitó: queda la frase,
  ahora a pantalla completa. Su revelación (palabra a palabra) y su salida las
  escribe Recorrido.tsx según el scroll; este componente es solo el texto.
*/
export function Frase() {
  return (
    <section className="vao-gran vao-gran--frase">
      <p className="vao-gran__texto">
        <Palabras texto={FRASE.texto} oro="no es una edición más" />
      </p>
    </section>
  );
}
