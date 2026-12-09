/*
  Lista de espera VAO — PÁGINA TÉCNICA PROVISIONAL.

  Sólo sirve para comprobar que la ruta compila, se renderiza, es responsive,
  lleva noindex y no carga tracking. No es diseño ni copy: el PROMPT 2 la
  sustituye entera por las secciones de la landing, que vivirán en
  src/components/lista-de-espera-vao/sections/ (convención del proyecto).
*/
export default function ListaDeEsperaVaoPage() {
  return (
    <main
      className="mx-auto flex min-h-dvh flex-col justify-center gap-4 py-16"
      style={{
        maxWidth: "var(--vao-max)",
        paddingInline: "var(--vao-gutter)",
      }}
    >
      <p
        className="text-xs font-medium uppercase tracking-widest"
        style={{ color: "var(--vao-muted)" }}
      >
        Página técnica · no publicada
      </p>
      <h1 className="text-2xl font-semibold sm:text-3xl">
        Lista de espera VAO
      </h1>
      <p style={{ color: "var(--vao-muted)" }}>
        Landing en preparación. Esta página solo verifica la infraestructura de
        la ruta y se sustituirá por el diseño definitivo.
      </p>
    </main>
  );
}
