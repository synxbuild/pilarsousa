import Link from "next/link";
import { MARCA, PRIVACIDAD_ACTUALIZADA, PRIVACIDAD_VERSION, TITULAR, type DatoLegal } from "@/lib/legal";

/*
  Texto legal del sitio (España): aviso legal (LSSI-CE), política de privacidad
  (RGPD y LOPDGDD) y política de cookies (LSSI-CE, art. 22.2).

  Describe lo que el sitio hace DE VERDAD (revisado contra el código el
  10/12/2026): qué formularios hay y adónde va cada dato, qué cookies y
  etiquetas se cargan (src/app/layout.tsx) y qué proveedores intervienen. Si
  se añade o se quita una herramienta, hay que actualizar este texto y
  PRIVACIDAD_VERSION en src/lib/legal.ts.

  ⚠️ Es una base redactada a partir del funcionamiento real del sitio, no
  asesoramiento jurídico: conviene que la revise quien lleve lo legal.
*/

function Dato({ valor, falta }: { valor: DatoLegal; falta: string }) {
  if (valor) return <>{valor}</>;
  return <span className="legal-pendiente">[Pendiente: {falta}]</span>;
}

const responsable = (
  <>
    <Dato valor={TITULAR.nombre} falta="nombre o razón social del titular" /> (en adelante, «{MARCA}»), con NIF{" "}
    <Dato valor={TITULAR.nif} falta="NIF" /> y domicilio en <Dato valor={TITULAR.domicilio} falta="domicilio" />
    {TITULAR.registro ? <>, inscrita en {TITULAR.registro}</> : null}. Email de contacto:{" "}
    {TITULAR.email ? <a href={`mailto:${TITULAR.email}`}>{TITULAR.email}</a> : <Dato valor={null} falta="email de contacto" />}.
  </>
);

const contacto = TITULAR.email ? (
  <a href={`mailto:${TITULAR.email}`}>{TITULAR.email}</a>
) : (
  <Dato valor={null} falta="email de contacto" />
);

export default function Privacidad() {
  return (
    <div className="legal-scope">
      <main className="legal">
        <header className="legal__cabecera">
          <p className="legal__marca">{MARCA}</p>
          <h1>Aviso legal, privacidad y cookies</h1>
          <p className="legal__fecha">
            Última actualización: {PRIVACIDAD_ACTUALIZADA} · versión {PRIVACIDAD_VERSION}
          </p>
          <nav className="legal__indice" aria-label="En esta página">
            <a href="#aviso-legal">Aviso legal</a>
            <a href="#privacidad">Privacidad</a>
            <a href="#cookies">Cookies</a>
          </nav>
        </header>

        {/* ── AVISO LEGAL ─────────────────────────────────────────────── */}
        <section id="aviso-legal" aria-labelledby="t-aviso">
          <h2 id="t-aviso">Aviso legal</h2>

          <h3>Titular del sitio</h3>
          <p>
            En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio
            electrónico (LSSI-CE), se informa de que este sitio web pertenece a {responsable}
          </p>

          <h3>Objeto</h3>
          <p>
            Este sitio presenta los programas, formaciones, eventos y listas de espera de {MARCA}, y permite
            inscribirse en ellos.
          </p>

          <h3>Propiedad intelectual</h3>
          <p>
            Los textos, imágenes, diseños, marcas y demás contenidos de este sitio pertenecen a {MARCA} o se usan con
            autorización. No se pueden reproducir, distribuir ni transformar sin permiso expreso, salvo para uso
            personal y privado.
          </p>

          <h3>Responsabilidad</h3>
          <p>
            {MARCA} procura que la información del sitio sea correcta y esté actualizada, pero no garantiza la
            ausencia de errores ni la disponibilidad continua del servicio. Los enlaces a sitios de terceros se
            ofrecen como referencia; {MARCA} no es responsable de su contenido.
          </p>

          <h3>Legislación aplicable</h3>
          <p>Este sitio se rige por la legislación española.</p>
        </section>

        {/* ── PRIVACIDAD ──────────────────────────────────────────────── */}
        <section id="privacidad" aria-labelledby="t-privacidad">
          <h2 id="t-privacidad">Política de privacidad</h2>
          <p>
            Esta política explica cómo se tratan tus datos personales conforme al Reglamento (UE) 2016/679 (RGPD) y
            a la Ley Orgánica 3/2018 de protección de datos y garantía de los derechos digitales (LOPDGDD).
          </p>

          <h3>1. Responsable del tratamiento</h3>
          <p>{responsable}</p>

          <h3>2. Qué datos tratamos</h3>
          <ul>
            <li>
              <strong>Lista de espera VAO.</strong> Tu nombre, email, número de WhatsApp y tu respuesta a «¿Por qué
              ahora?». Además, tu número de invitación (el orden en que llegaste), la fecha en que te registraste y la
              versión de esta política que aceptaste.
            </li>
            <li>
              <strong>Otros formularios del sitio</strong> (otras listas de espera, registros a eventos,
              formaciones, el test y el juego): los datos que escribas en cada uno, normalmente nombre, email,
              teléfono y tus respuestas.
            </li>
            <li>
              <strong>Datos de navegación.</strong> Un identificador anónimo de tu llegada a la lista de espera VAO
              (en una cookie), los parámetros de la campaña por la que llegaste (UTM) y las páginas que visitas.
              Tu país aproximado se deduce de la conexión solo para preseleccionar el prefijo telefónico y no se
              guarda; tu dirección IP se usa un momento para frenar abusos y tampoco se guarda.
            </li>
            <li>
              <strong>Medición y publicidad</strong>, mediante cookies y tecnologías similares (ver{" "}
              <a href="#cookies">Cookies</a>).
            </li>
          </ul>

          <h3>3. Para qué los usamos y con qué base legal</h3>
          <ul>
            <li>
              <strong>Gestionar tu inscripción</strong> en la lista de espera o en el evento o formación que elijas,
              asignarte tu número de invitación y avisarte, por email o WhatsApp, del lanzamiento y de lo
              relacionado con aquello en lo que te inscribiste. Base: tu consentimiento (art. 6.1.a RGPD), que das
              al enviar el formulario después de leer el aviso que lo acompaña.
            </li>
            <li>
              <strong>Gestionar la compra</strong> de una formación, si la haces. Base: la ejecución del contrato
              (art. 6.1.b RGPD) y las obligaciones legales, como las fiscales (art. 6.1.c).
            </li>
            <li>
              <strong>Medir el uso del sitio y la eficacia de las campañas.</strong> Base: tu consentimiento para
              las cookies que lo requieren; las estadísticas sin cookies se basan en el interés legítimo de conocer
              el uso del sitio (art. 6.1.f RGPD).
            </li>
            <li>
              <strong>Proteger el sitio</strong> frente a envíos automáticos y abusos. Base: interés legítimo (art.
              6.1.f RGPD).
            </li>
          </ul>
          <p>No se toman decisiones automatizadas que te afecten ni se elaboran perfiles con efectos jurídicos.</p>

          <h3>4. Cuánto tiempo los conservamos</h3>
          <p>
            Mientras dure aquello en lo que te inscribiste y hasta que retires tu consentimiento o pidas su
            supresión. Después, se conservan bloqueados solo durante los plazos en que puedan exigirse
            responsabilidades legales. Los datos de compras se conservan el tiempo que exige la normativa fiscal.
          </p>

          <h3>5. Quién más los trata</h3>
          <p>
            No vendemos tus datos ni los cedemos a terceros, salvo obligación legal. Sí los tratan, por cuenta de{" "}
            {MARCA} y con contrato de encargo, estos proveedores:
          </p>
          <ul>
            <li>Vercel Inc. — alojamiento del sitio y estadísticas de visitas sin cookies.</li>
            <li>Supabase Inc. — base de datos de las inscripciones.</li>
            <li>HighLevel Inc. (GoHighLevel) — gestión de contactos y envío de comunicaciones.</li>
            <li>Sierra Labs — panel de seguimiento de registros y visitas durante los lanzamientos.</li>
            <li>Stripe — cobro de las compras, en su propia página de pago.</li>
            <li>Google, Meta Platforms y Microsoft — medición y publicidad (ver Cookies).</li>
          </ul>
          <p>
            Algunos de estos proveedores están en Estados Unidos. Las transferencias se amparan en el Marco de
            Privacidad de Datos UE-EE. UU. o en las cláusulas contractuales tipo de la Comisión Europea.
          </p>

          <h3>6. Tus derechos</h3>
          <p>
            Puedes pedir el acceso a tus datos, su rectificación o supresión, la limitación u oposición a su
            tratamiento y su portabilidad, y retirar tu consentimiento en cualquier momento sin que eso afecte a lo
            hecho antes. Escríbenos a {contacto} indicando qué derecho quieres ejercer; podemos pedirte que
            acredites tu identidad.
          </p>
          <p>
            Si crees que no hemos atendido bien tu solicitud, puedes reclamar ante la Agencia Española de
            Protección de Datos (
            <a href="https://www.aepd.es" target="_blank" rel="noopener">
              www.aepd.es
            </a>
            ).
          </p>

          <h3>7. Menores</h3>
          <p>
            Las inscripciones están dirigidas a mayores de 14 años. Si tienes menos, no envíes tus datos sin el
            consentimiento de tus padres o tutores.
          </p>

          <h3>8. Seguridad</h3>
          <p>
            Aplicamos medidas técnicas y organizativas para proteger tus datos: conexiones cifradas, acceso
            restringido a la base de datos (solo desde el servidor) y proveedores con garantías de seguridad.
          </p>

          <h3>9. Cambios</h3>
          <p>
            Si esta política cambia, se publicará aquí con su nueva fecha. Con cada inscripción en la lista de
            espera VAO se guarda la versión que estaba vigente.
          </p>
        </section>

        {/* ── COOKIES ─────────────────────────────────────────────────── */}
        <section id="cookies" aria-labelledby="t-cookies">
          <h2 id="t-cookies">Política de cookies</h2>
          <p>
            Las cookies son pequeños archivos que el sitio guarda en tu navegador. Algunas son necesarias para que
            funcione; otras sirven para medir el uso del sitio y la publicidad, y requieren tu consentimiento.
          </p>

          <h3>Necesarias</h3>
          <div className="legal__tabla" role="region" aria-label="Cookies necesarias" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Cookie</th>
                  <th>Titular</th>
                  <th>Para qué</th>
                  <th>Duración</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>vao_llegada</td>
                  <td>{MARCA}</td>
                  <td>Recordar tu número de llegada a la lista de espera VAO y que ya abriste el sobre.</td>
                  <td>1 año</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Algunas páginas (el test y el juego) guardan además tu progreso en el almacenamiento local del navegador,
            solo para que no lo pierdas.
          </p>

          <h3>De medición y publicidad</h3>
          <div className="legal__tabla" role="region" aria-label="Cookies de medición y publicidad" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Herramienta</th>
                  <th>Titular</th>
                  <th>Para qué</th>
                  <th>Duración</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Google Tag Manager</td>
                  <td>Google</td>
                  <td>Gestionar las etiquetas de medición del sitio. Puede instalar las cookies de las herramientas de Google que estén activas (como _ga, de Google Analytics).</td>
                  <td>Hasta 2 años</td>
                </tr>
                <tr>
                  <td>Meta Pixel (_fbp)</td>
                  <td>Meta Platforms</td>
                  <td>Medir y mejorar los anuncios en Facebook e Instagram.</td>
                  <td>3 meses</td>
                </tr>
                <tr>
                  <td>Microsoft Clarity (_clck, _clsk)</td>
                  <td>Microsoft</td>
                  <td>Entender cómo se usa la página (mapas de calor y grabaciones de la navegación).</td>
                  <td>1 año / 1 día</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>Las estadísticas de Vercel y el panel de visitas de Sierra Labs no usan cookies.</p>

          <h3>Cómo gestionarlas</h3>
          <p>
            Puedes bloquear o borrar las cookies desde la configuración de tu navegador (Chrome, Safari, Firefox,
            Edge…). Si bloqueas las necesarias, puede que algunas partes del sitio no funcionen bien.
          </p>
        </section>

        <footer className="legal__pie">
          <Link href="/">Volver al inicio</Link>
          <p>
            {MARCA} · {new Date().getFullYear()}
          </p>
        </footer>
      </main>
    </div>
  );
}
