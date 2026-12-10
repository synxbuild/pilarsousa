/*
  Avisa al servidor de que este visitante abrió el sobre (soltó el hilo).
  /registro lo exige: sin esta marca responde "bloqueado".

  Se pide al soltarse el hilo, sin esperar a la respuesta: la animación no
  depende de la red. El formulario la vuelve a pedir antes de enviar; si ya
  salió bien, devuelve la misma promesa resuelta y no hace otra petición. Si
  falló (red caída), se reintenta.
*/
let pendiente: Promise<boolean> | null = null;

export function abrirSobre(): Promise<boolean> {
  pendiente ??= fetch("/api/lista-de-espera-vao/apertura", { method: "POST" })
    .then((res) => res.json())
    .then((datos: { ok?: boolean }) => Boolean(datos.ok))
    .catch(() => false)
    .then((ok) => {
      if (!ok) pendiente = null;
      return ok;
    });
  return pendiente;
}
