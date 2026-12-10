/*
  Lista de espera VAO — TODO el texto visible de la landing.

  Los textos marcados APROBADO vienen literales del brief de Pilar
  («Brief landing · Lista de espera VAO (13·03)») o de decisiones confirmadas
  después. No se reescriben ni se adaptan: cualquier cambio necesita
  autorización.

  Los marcados FUNCIONAL son microtextos de interfaz que el brief no fija
  (etiquetas, errores de validación). Son mínimos y están pendientes de
  revisión.

  Lo que NUNCA puede aparecer: "academia", "membresía", "plataforma nueva",
  "curso", "4.ª edición", precios, módulos, formato, qué pasa el 13·03,
  preguntas frecuentes ni listas de beneficios.
*/

export const REINICIO = {
  /* APROBADO */
  consola: "Volver al Origen se está reiniciando…",
  /* APROBADO — easter egg del logo (13 toques) */
  accesoDenegado: "Acceso denegado. Vuelve el 13·03.",
  /* APROBADO (pedido por Bruno) — indicación de bajar, al pie de la apertura */
  bajar: "Scroll",
};

export const CUENTA_ATRAS = {
  /* APROBADO */
  fecha: { dia: "13", mes: "03" },
  /* APROBADO */
  frase: "Lo que viene no es una edición más.",
  /* APROBADO (brief: días · horas · minutos · segundos) */
  unidades: ["Días", "Horas", "Minutos", "Segundos"] as const,
  /* FUNCIONAL — solo para lectores de pantalla */
  descripcionSr: "Cuenta atrás hasta el 13 de marzo.",
};

export const SOBRE = {
  /* APROBADO */
  texto: [
    "Hay algo que todavía no podemos contarte.",
    "Pero puedes ser de las primeras personas en recibirlo.",
  ],
  /* APROBADO */
  indicacion: "Tira del hilo",
  /* APROBADO (frase opcional del brief, confirmada) */
  filtro: "Si no lo haces tú por ti, nadie lo va a hacer por ti.",
  /* APROBADO */
  claveIncorrecta: "Todavía no. Mira con atención.",
  /* FUNCIONAL */
  claveEtiqueta: "Clave",
  claveBoton: "Abrir",
  /* FUNCIONAL — solo lectores de pantalla */
  hiloAyudaSr:
    "Arrastra el hilo hacia abajo o mantén pulsada la barra espaciadora para tirar de él.",
  puntadaSr: (n: number, total: number) => `Puntada ${n} de ${total}.`,
  hiloSueltoSr: "El hilo se ha soltado.",
};

export const INVITACION = {
  /* APROBADO */
  titulo: ["Estás invitada,", "estás invitado."],
  /* APROBADO */
  texto: "Quien esté en la lista lo sabrá antes que nadie.",
  /* APROBADO (campos del brief) */
  campos: {
    nombre: "Nombre",
    email: "Email",
    whatsapp: "WhatsApp",
    porQueAhora: "¿Por qué ahora?",
  },
  /* APROBADO */
  boton: "Acepto la invitación",
  /* APROBADO (decisión confirmada) */
  emailRepetido: "Ese email ya está en la lista.",
  /* FUNCIONAL — validación */
  errores: {
    nombre: "Escribe tu nombre.",
    email: "Revisa el email.",
    whatsapp: "Revisa el número de WhatsApp.",
    porQueAhora: "Escribe tu respuesta.",
    envio: "No se ha podido enviar. Inténtalo de nuevo.",
  },
  /* FUNCIONAL — solo lectores de pantalla */
  enviandoSr: "Enviando…",
  /* DADO POR BRUNO (10/12/2026). La palabra "privacidad" enlaza a /privacidad. */
  privacidad: { antes: "Al registrarte aceptas la política de ", enlace: "privacidad", despues: "." },
};

export const CONFIRMACION = {
  /* APROBADO */
  texto: ["Ya estás dentro.", "El 1 % restante se revelará primero a la lista."],
};

export const SONIDO = {
  /* FUNCIONAL */
  etiqueta: "Sonido",
  activado: "Sí",
  desactivado: "No",
};
