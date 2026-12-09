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
