/*
  Sonidos de la landing, sintetizados con Web Audio: no hay ningún archivo de
  audio que descargar.

  APAGADOS POR DEFECTO. El AudioContext se crea solo cuando la persona activa
  el interruptor (un gesto suyo, que es además lo que exigen Safari y Chrome
  para poder sonar). Nada suena al entrar.

  Todos son cortos y graves de volumen: acompañan, no anuncian.
*/

export type TipoSonido = "puntada" | "lacre" | "clave-mal" | "exito";

export function crearContexto(): AudioContext | null {
  const Ctor =
    typeof window !== "undefined"
      ? window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;
  return Ctor ? new Ctor() : null;
}

/** Tono con envolvente: ataque corto y caída exponencial. */
function tono(
  ctx: AudioContext,
  destino: AudioNode,
  frecuencia: number,
  inicio: number,
  duracion: number,
  volumen: number,
  tipo: OscillatorType = "sine",
  glissando?: number,
) {
  const osc = ctx.createOscillator();
  const gan = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, inicio);
  if (glissando) osc.frequency.exponentialRampToValueAtTime(glissando, inicio + duracion);
  gan.gain.setValueAtTime(0.0001, inicio);
  gan.gain.exponentialRampToValueAtTime(volumen, inicio + 0.012);
  gan.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  osc.connect(gan).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + duracion + 0.05);
}

/** Ráfaga de ruido filtrado: el chasquido del lacre al partirse. */
function chasquido(ctx: AudioContext, destino: AudioNode, inicio: number) {
  const largo = Math.floor(ctx.sampleRate * 0.16);
  const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < largo; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 3;
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = 1400;
  filtro.Q.value = 0.9;
  const gan = ctx.createGain();
  gan.gain.value = 0.35;
  fuente.connect(filtro).connect(gan).connect(destino);
  fuente.start(inicio);
}

export function tocar(ctx: AudioContext, tipo: TipoSonido) {
  const t = ctx.currentTime + 0.01;
  const salida = ctx.createGain();
  salida.gain.value = 0.9;
  salida.connect(ctx.destination);

  switch (tipo) {
    case "puntada":
      /* Un "tic" metálico y breve, como un hilo que salta. */
      tono(ctx, salida, 2400, t, 0.07, 0.035, "triangle", 1500);
      break;
    case "lacre":
      /* Chasquido + una campana grave que se queda resonando. */
      chasquido(ctx, salida, t);
      tono(ctx, salida, 196, t + 0.05, 2.4, 0.07);
      tono(ctx, salida, 294, t + 0.05, 1.9, 0.04);
      tono(ctx, salida, 588, t + 0.05, 1.2, 0.018);
      break;
    case "clave-mal":
      tono(ctx, salida, 140, t, 0.22, 0.05, "sine", 110);
      break;
    case "exito":
      /* Dos notas que suben: la llegada al 99 %. */
      tono(ctx, salida, 392, t, 1.4, 0.05);
      tono(ctx, salida, 587, t + 0.18, 1.8, 0.045);
      tono(ctx, salida, 1174, t + 0.18, 0.9, 0.012);
      break;
  }
}
