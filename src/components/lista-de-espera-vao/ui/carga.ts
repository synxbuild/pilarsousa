/*
  Coordinación de rendimiento entre efectos.

  Mientras ocurre algo que tiene que ir fluido —se tira del hilo, se abre el
  sobre— la lluvia de fondo baja su cadencia para no competir por la CPU/GPU
  del móvil (ver LluviaVao). Es un contador: varios efectos pueden pedirlo a la
  vez y solo se libera cuando terminan todos.
*/
let intensos = 0;

export const cargaIntensa = {
  entrar() {
    intensos += 1;
  },
  salir() {
    intensos = Math.max(0, intensos - 1);
  },
  get activa() {
    return intensos > 0;
  },
};

/*
  Ambiente de la escena. Cuando el sobre es lo único en pantalla (el clímax),
  la lluvia baja a ~12 fps además de oscurecerse (CSS): el mundo se enfoca.
  Lo escribe Recorrido.tsx; no cuenta como "carga intensa".
*/
export const ambiente = { lento: false, oro: 0 };
/* `oro` (0 o 1): la lluvia vira al dorado y vuelve al verde con suavidad
   (LluviaVao interpola). Lo usa la ceremonia del sello (Invitacion.tsx). */
