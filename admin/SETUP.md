# Configuración del panel administrativo de BioFutbol

Sigue estos pasos una sola vez para dejar el panel funcionando con datos reales.

## 1. Crear el proyecto de Firebase

1. Entra a https://console.firebase.google.com con tu cuenta de Google.
2. "Agregar proyecto" → nómbralo `biofutbol` (o el nombre que prefieras) → seguir los pasos (puedes desactivar Google Analytics, no es necesario).

## 2. Activar los 3 servicios que usa el panel

Dentro del proyecto, en el menú lateral:

- **Authentication** → pestaña "Sign-in method" → activa **"Correo electrónico/contraseña"**.
- **Firestore Database** → "Crear base de datos" → modo **producción** → elige la región más cercana (ej. `us-east1`).
- **Storage** → "Comenzar" → modo **producción**.

## 3. Crear los dos usuarios administradores

En **Authentication → Users → "Add user"**, crea exactamente estos dos:

- `admin1@biofutbol.app` (Juan Carlos)
- `admin2@biofutbol.app` (Nicol)

Ponle a cada uno una **clave larga y propia**: nunca la cédula, el teléfono ni una fecha. No la escribas en este archivo ni en ninguna parte del repositorio, porque es público. Para cambiarla: Authentication → el usuario → "Reset password".

En el panel, cada uno inicia sesión escribiendo solo `admin1` o `admin2` (sin el `@biofutbol.app`, el sistema lo agrega solo).

### 3.1. Dar permiso a cada cuenta

En **Firestore Database → Datos**, colección **admins**, crea un documento por cuenta. El ID del documento es el UID que aparece en Authentication.

| Quién | Campo `rol` | Qué puede hacer |
|---|---|---|
| Dueños | sin campo `rol` | Todo |
| Asesor comercial | `comercial` | Clientes, cobros, cotizaciones, simulador y manuales. No ve finanzas ni auditoría, no cambia las imágenes de la página y no elimina clubes |

Para retirar a un asesor, borra su documento en **admins** y desactiva su usuario en Authentication.

## 4. Configurar las reglas de seguridad

- **Firestore Database → Reglas**: pega el contenido de `admin/firestore.rules` (ya está en el repositorio) y publica.
- **Storage → Reglas**: pega el contenido de `admin/storage.rules` y publica.

Esto asegura que: cualquiera puede *enviar* el formulario público de registro, pero solo las cuentas de la colección `admins` pueden ver, editar o borrar datos de clientes, y solo ustedes pueden generar contratos.

## 5. Conectar el panel a tu proyecto

1. En Firebase Console → ⚙️ **Configuración del proyecto** → baja hasta "Tus apps" → clic en el ícono `</>` (Web) → regístrala con el nombre "Panel BioFutbol".
2. Copia el objeto `firebaseConfig` que te muestra (apiKey, authDomain, projectId, etc.).
3. Pégalo en el archivo **`admin/js/firebase-config.js`** del repositorio, reemplazando los valores de ejemplo.
4. Sube (commit + push) ese cambio — listo, el panel ya está conectado.

## 6. (Opcional) Envío automático de correo con EmailJS

Si quieres que el botón "Enviar por correo" funcione:

1. Crea una cuenta gratis en https://www.emailjs.com
2. Conecta tu correo (Gmail u otro) como "Email Service".
3. Crea una plantilla ("Email Template") con estas variables: `{{to_email}}`, `{{to_name}}`, `{{club_nombre}}`, `{{asunto}}`, `{{mensaje}}`, `{{boton_texto}}`, `{{boton_url}}` (deja también `{{contrato_url}}` por si alguna plantilla vieja la usa). El cuerpo del correo puede ser tan simple como: "Hola {{to_name}}, {{mensaje}}" y un botón con texto `{{boton_texto}}` que enlace a `{{boton_url}}`. Con esta única plantilla se envían contratos, recibos y recordatorios de pago.
4. En "Account" copia tu **Public Key**, y del servicio/plantilla copia el **Service ID** y **Template ID**.
5. Pégalos en `admin/js/firebase-config.js` en las 3 variables `EMAILJS_...`.

Si no lo configuras, el botón de correo simplemente te avisa que falta configurarlo — el resto del panel funciona igual.

### 6.1. Segunda plantilla: recordatorios automáticos de cobro (CRM de cobros)

`admin/crm-cobros.html` (el CRM de cobros del súper-admin, enlazado desde "CRM de cobros" en `index.html`) envía un correo de recordatorio de pago distinto — con su propio diseño — a cada club que esté a 3 días o menos de su fecha de pago (o ya vencido) y no haya recibido un recordatorio ese mismo día. Se envía solo mientras tengas el panel abierto (no es un servidor corriendo solo, así que conviene abrir el CRM de cobros al menos una vez al día).

1. En tu cuenta de EmailJS crea una **segunda plantilla** (Email Template) — con el mismo "Email Service" que ya conectaste.
2. En el editor de la plantilla, activa la vista de código (HTML) y pega el contenido de `admin/js/email-template-cobro.html` de este repo tal cual (usa `{{to_name}}`, `{{club_nombre}}`, `{{estado_texto}}`, `{{whatsapp_link}}`, `{{fecha_hoy}}` y el bloque en crudo `{{{pago_extra_html}}}` para la nota de pago por Llave, que solo se llena para clubes de Colombia).
3. En "To Email" de la plantilla pon `{{to_email}}` y en "Subject" algo como `Recordatorio de pago - BioFutbol - {{club_nombre}}` (sin emojis, para no activar filtros de spam).
4. Copia el **Template ID** de esta segunda plantilla y pégalo en `admin/js/firebase-config.js`, en la variable `EMAILJS_TEMPLATE_ID_COBRO`.

Mientras `EMAILJS_TEMPLATE_ID_COBRO` quede sin configurar, el CRM de cobros muestra un aviso y solo te deja usar el botón de WhatsApp de cada club (no envía correos).

### 6.2. Tercera plantilla: recordatorios automáticos de pago a socios (cada club)

Desde la pestaña "Pagos" de `admin/club-panel.html`, cualquier club puede activar en la tarjeta "Recordatorios automáticos por correo" el envío 100% automático de recordatorios a sus propios socios/acudientes — sin que el club tenga que escribirle a nadie. Cada club define su propia ventana de días (por ejemplo, "empezar 3 días antes del vencimiento" y "dejar de enviar 5 días después"), y el correo lleva el valor a pagar y a dónde pagar (Nequi, transferencia, efectivo o el link de pago del club). Igual que el CRM de cobros, se envía cada vez que un admin del club abre el panel (no hay servidor corriendo solo), así que el correo sale apenas alguien del club entra ese día — y solo una vez por socio por día.

1. En tu cuenta de EmailJS crea una **tercera plantilla** (Email Template) — con el mismo "Email Service".
2. En el editor de la plantilla, activa la vista de código (HTML) y pega el contenido de `admin/js/email-template-recordatorio-socio.html` de este repo tal cual (usa `{{to_name}}`, `{{club_nombre}}`, `{{estado_texto}}`, `{{monto_texto}}`, `{{fecha_hoy}}` y los bloques en crudo `{{{metodos_pago_html}}}` y `{{{boton_pago_html}}}`).
3. En "To Email" de la plantilla pon `{{to_email}}` y en "Subject" algo como `Recordatorio de pago - {{club_nombre}}` (sin emojis, para no activar filtros de spam).
4. Copia el **Template ID** de esta tercera plantilla y pégalo en `admin/js/firebase-config.js`, en la variable `EMAILJS_TEMPLATE_ID_SOCIO`.

Mientras `EMAILJS_TEMPLATE_ID_SOCIO` quede sin configurar, la tarjeta de recordatorios automáticos de cada club muestra un aviso y no envía nada (tampoco afecta el botón manual "Recordar por correo a todos los pendientes", que solo funciona una vez esté configurada).

## 7. Probar

1. Abre `https://biocolombiaplus-max.github.io/biofutbol-landing/admin/login.html`
2. Entra con `admin1` y la clave que le pusiste.
3. Crea un cliente de prueba, genera el contrato, y prueba el botón de WhatsApp.
4. Revisa `auditoria.html` — debe aparecer cada acción que hiciste.

## Cómo se usa día a día

- **Cuando cierras un negocio nuevo**: usa "Nuevo cliente" en el panel (rápido, vos cargás los datos), o comparte el link de `registro.html` (botón "Copiar link de registro") para que el cliente los diligencie él mismo después de pagar.
- **Generar y enviar el contrato**: entra al cliente → "Generar contrato PDF" → "Enviar por WhatsApp" (o "por correo").
- **Registrar un pago**: entra al cliente → "Registrar pago recibido" — actualiza automáticamente la próxima fecha de vencimiento (+30 días).
- **Ver qué vence pronto**: el dashboard principal (`index.html`) siempre muestra los pagos por vencer (5 días) y los vencidos en rojo, sin que nadie tenga que revisar manualmente.
- **Auditoría**: todo lo que hacen admin1 y admin2 queda registrado con fecha, hora y quién lo hizo — `auditoria.html`.

## Importante sobre el contrato

El texto del contrato que genera el botón "Generar contrato PDF" es una **plantilla**. Cubre las cláusulas básicas (objeto, alcance, valor, plazo, vigencia, obligaciones, datos personales, firmas), pero **te recomiendo que un abogado lo revise** antes de usarlo formalmente con clientes reales — no reemplaza asesoría legal.
