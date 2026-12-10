import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/* Solo en desarrollo: abrir el localhost desde el móvil por la red de casa
   (http://<IP del ordenador>:3000). Next bloquea por defecto los recursos de
   desarrollo pedidos desde otro origen, y la página se quedaba sin JavaScript
   (congelada en la primera pantalla). Se permiten las IP privadas que tenga
   este ordenador ahora mismo, sin escribirlas a mano: el router puede
   cambiarlas. En producción esta opción no hace nada. */
const ipsDeLaRed = Object.values(networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => i!.address);

/* Link personal del webinar (/vivo/<token>?e=<email>): lo atiende el panel de
   Sierra, pero el contacto ve el dominio de la landing. El panel registra el
   ingreso y redirige al Zoom; la redirección pasa tal cual por el rewrite. */
const panelSierra = process.env.NEXT_PUBLIC_SIERRA_URL?.replace(/\/+$/, "");
/* Grupo de WhatsApp fijo del lanzamiento (/grupo/<token>): el panel manda a
   cada persona al grupo vigente y rota solo cuando uno se llena. */
const webinarSierra = panelSierra
  ? [
      { source: "/vivo/:token", destination: `${panelSierra}/w/:token` },
      { source: "/grupo/:token", destination: `${panelSierra}/g/:token` },
    ]
  : [];

const nextConfig: NextConfig = {
  allowedDevOrigins: ipsDeLaRed,

  images: {
    /* Next 16 solo permite los valores de quality declarados acá; pedir uno
       fuera de la lista se ignora silenciosamente y sirve el default (75).
       90 es para el fondo del Hero de Volver al Origen, que se escala por encima
       de su tamaño real y no tiene margen para perder detalle. */
    qualities: [75, 90],
  },

  async rewrites() {
    /* beforeFiles, y NO la lista suelta que devuelve rewrites() por defecto.

       Esa lista corresponde a "afterFiles": se evalúa DESPUÉS de las rutas del
       sistema de archivos, así que sólo sirve para URLs que no existen. Como /
       sí existe —la sirve (ventas-root)— la regla no llegaba a aplicarse nunca
       y el dominio de pauta seguía mostrando la landing de venta.

       beforeFiles se evalúa antes que los archivos, que es lo que hace falta
       para sustituir una ruta que ya existe. */
    return {
      beforeFiles: [
        ...webinarSierra,

        /* URL pública del Seminario de Neurometafísica y su confirmación.
           Los componentes viven en neurometafisica-v1; el visitante conserva
           /registro. La versión anterior de /registro (la masterclass) vive
           en /metafisica-v2 como respaldo. */
        {
          source: "/registro",
          destination: "/neurometafisica-v1",
        },
        {
          source: "/registro/gracias",
          destination: "/neurometafisica-v1/gracias",
        },

      /* En el dominio de pauta la raíz sirve la LISTA DE ESPERA VAO
         (/lista-de-espera-vao), no la de venta. Antes servía /volver-al-origen
         (la lista de espera de la tercera edición), que sigue publicada en su
         ruta y en los slugs /lista-de-espera-3* de abajo.

         ⚠️ Antes de llevar esto a master, el resto del lanzamiento de VAO
         (docs/HANDOFF.md, "Lanzamiento"): quitarla de rutas-sin-tracking.ts
         —con el rewrite, el servidor la vería excluida y el navegador como
         "/", y el tracking quedaría a medias—, ENVIO_REAL_ACTIVO = true (si no,
         los registros van al contador de prueba) y el noindex del layout.

         Es un rewrite y no un redirect: la URL sigue siendo lp.pilarsousa.es/ y
         el visitante nunca ve /lista-de-espera-vao. Con un redirect la barra de
         direcciones cambiaría y las URL de la pauta dejarían de coincidir con
         lo que se comparte.

         Condicionado por host, igual que el resto de reglas de este archivo:
         los demás dominios conservan la landing de venta en su raíz. */
        {
          source: "/",
          has: [{ type: "host", value: "lp.pilarsousa.es" }],
          destination: "/lista-de-espera-vao",
        },

        /* La misma landing (la lista de espera VAO), además, bajo un slug con
           nombre. Hasta la rama lista-de-espera-vao llevaban a
           /volver-al-origen; ahora siguen a la raíz del dominio de pauta.

           La raíz sigue sirviéndola: esto NO la sustituye, se suma. Son dos
           puertas a la misma página, para poder repartir tráfico de pauta con
           una URL que se explica sola cuando se comparte por WhatsApp o se lee
           en pantalla.

           También es rewrite y no redirect, por lo mismo que la regla de
           arriba: la URL que ve el visitante es la que se compartió, y no salta
           a /lista-de-espera-vao a mitad de camino.

           El alias sin el ".0" existe porque algunos gestores de anuncios,
           acortadores y clientes de correo cortan una URL al encontrar un punto
           seguido de dígitos —lo leen como extensión de archivo— y dejarían el
           enlace roto. Las dos formas llevan al mismo sitio, así que da igual
           cuál se pegue.

           Sin condición de host, a diferencia de la raíz: el slug es
           inequívoco y no pisa ninguna ruta existente, así que puede
           responder también en el dominio principal. */
        {
          source: "/lista-de-espera-3.0",
          destination: "/lista-de-espera-vao",
        },
        {
          source: "/lista-de-espera-3",
          destination: "/lista-de-espera-vao",
        },

        /* Su antigua página de gracias, también a la landing.

           La lista de espera VAO no tiene página de gracias: la confirmación
           aparece en la propia tarjeta. Estas URL eran las de gracias de
           /volver-al-origen bajo el slug; quien llegue por un enlace viejo
           entra ahora a la landing, como el resto de la familia del slug, en
           vez de ver el agradecimiento de otra campaña. */
        {
          source: "/lista-de-espera-3.0/gracias",
          destination: "/lista-de-espera-vao",
        },
        {
          source: "/lista-de-espera-3/gracias",
          destination: "/lista-de-espera-vao",
        },
      ],
    };
  },

  async redirects() {
    return [
      /* /registro es la única URL pública del seminario: la interna
         (/neurometafisica-v1) lleva ahí, con sus parámetros de campaña.
         /metafisica-v2 (la masterclass que estaba antes en /registro) NO
         redirige: sigue accesible como respaldo, con noindex. */
      {
        source: "/neurometafisica-v1",
        destination: "/registro",
        permanent: false,
      },
      {
        source: "/neurometafisica-v1/gracias",
        destination: "/registro/gracias",
        permanent: false,
      },

      /* Nombres anteriores (cientifico-v2 y cientifico-v3): llevan cada uno
         a su landing con el nombre nuevo, así ningún enlace ya compartido
         termina en un 404. */
      {
        source: "/cientifico-v2",
        destination: "/registro",
        permanent: false,
      },
      {
        source: "/cientifico-v2/gracias",
        destination: "/registro/gracias",
        permanent: false,
      },
      {
        source: "/cientifico-v3",
        destination: "/metafisica-v2",
        permanent: false,
      },
      {
        source: "/cientifico-v3/gracias",
        destination: "/metafisica-v2/gracias",
        permanent: false,
      },

      /* NOTA: aquí había un redirect de /ventas a / en el dominio de pauta,
         de cuando la raíz era la landing de venta. Se retiró al pasar la raíz
         a la lista de espera: mantenerlo habría mandado a quien buscara la
         página de venta a un formulario de espera, y habría dejado esa landing
         inalcanzable en ese dominio. Ahora /ventas la sirve directamente. */
      /* ── LA GRACIAS DEL BOOTCAMP ESTÁ EN /bootcamp-v2/gracias-k7q2x9 ──

         Salió de /bootcamp/gracias para que no se pueda adivinar, y después
         la landing entera pasó de /bootcamp a /bootcamp-v2. Estas tres reglas
         son la red para el checkout, que todavía puede apuntar a cualquiera de
         las rutas viejas: sin ellas, el comprador caería en un 404 justo
         después de pagar.

         ⚠️ /bootcamp a secas NO se redirige a propósito: la landing se retiró
         de esa URL y tiene que dar 404.

         ⚠️ SON TEMPORALES. Mientras existan, la ruta vieja sigue llevando a la
         página y ocultarla no sirve de nada. Quitarlas en cuanto la URL de
         éxito del checkout apunte a /bootcamp-v2/gracias-k7q2x9. */
      {
        source: "/gracias",
        destination: "/bootcamp-v2/gracias-k7q2x9",
        permanent: false,
      },
      {
        source: "/bootcamp/gracias",
        destination: "/bootcamp-v2/gracias-k7q2x9",
        permanent: false,
      },
      {
        source: "/bootcamp/gracias-k7q2x9",
        destination: "/bootcamp-v2/gracias-k7q2x9",
        permanent: false,
      },

      /* ── EL DIAGNÓSTICO SE LLAMABA /analisis ──

         Se renombró a /diagnostico, que es como se le llama en el copy, en el
         email y en el documento del cliente: la URL decía una palabra y la
         página otra.

         Estas dos reglas son la red para lo que ya salió con la URL vieja —un
         enlace compartido, un marcador, lo que tenga cableado GoHighLevel en la
         automatización del email—. Sin ellas, todo eso es un 404 justo en el
         embudo de captación.

         ── LAS DOS REGLAS, Y EN ESTE ORDEN ──

         `:ruta*` casa con uno o más segmentos, pero NO con ninguno: sólo con esa
         regla, /analisis a secas —que es la que se comparte— seguiría rota. La
         primera cubre la raíz y la segunda todo lo que cuelga: /analisis/encuesta
         y /analisis/resultado, con sus parámetros, que Next conserva solo.

         ── `permanent: false` (307), NO 308 ──

         Un permanente se queda cacheado en el navegador de quien lo reciba y ya
         no hay forma de retirarlo desde el servidor. Mientras la ruta lleve
         noindex y el copy siga siendo un borrador, conviene poder deshacer esto
         sin dejar a nadie con un salto pegado. Cuando el embudo esté cerrado y
         se retire el noindex, esto pasa a `true` para que los buscadores
         traspasen la autoridad. */
      {
        source: "/analisis",
        destination: "/diagnostico",
        permanent: false,
      },
      {
        source: "/analisis/:ruta*",
        destination: "/diagnostico/:ruta*",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
