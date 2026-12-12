import { Fragment } from "react";

/*
  Un texto partido en palabras para la revelación por máscara.

  Cada palabra es una caja que recorta (.vao-pal) con la palabra dentro
  (.vao-pal__in): Recorrido.tsx desliza, desenfoca y funde la de dentro según
  el scroll, palabra a palabra. Sin hooks ni estado: se renderiza en el servidor
  y lee igual que la frase original (los espacios siguen siendo espacios).

  `oro` es el fragmento clave (cursiva dorada): las palabras que caen dentro.
*/
export function Palabras({ texto, oro }: { texto: string; oro?: string }) {
  const desde = oro ? texto.indexOf(oro) : -1;
  const hasta = desde >= 0 && oro ? desde + oro.length : -1;
  const crudas = texto.split(" ");
  const palabras = crudas.map((p, i) => {
    const a = crudas.slice(0, i).reduce((n, q) => n + q.length + 1, 0);
    return { p, oro: desde >= 0 && a >= desde && a + p.length <= hasta };
  });

  return (
    <>
      {palabras.map((w, i) => (
        <Fragment key={i}>
          <span className="vao-pal">
            <span className={w.oro ? "vao-pal__in vao-pal__oro vao-oro-texto" : "vao-pal__in"}>{w.p}</span>
          </span>
          {i < palabras.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}
