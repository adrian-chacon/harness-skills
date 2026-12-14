# Estudio Lumen — notas para Claude

Sitio de una sola página para un estudio de fotografía, con un formulario de contacto. Vite + JS sin framework; el envío lo hace un PHP en el hosting compartido.

## Historia
En octubre migramos de Gulp a Vite. Antes el CSS se compilaba con Sass; ya no. La primera versión del formulario usaba Formspree y se abandonó en noviembre.

## Reglas
- Todo el texto visible va en español neutro.
- No instalar dependencias nuevas sin preguntar.
- Nada de push sin que yo lo pida.

## Formulario
- El formulario envía por `fetch` a `/api/contacto`.
- Ojo con el botón: si se vuelve a pintar el formulario se pierde la clase `enviando`. Usar siempre la constante `ENVIANDO` de `src/form/enviar.js`, no leer la clase del DOM. Esto ya nos costó un día.
- El honeypot es el campo `sitio_web`: si llega con texto, se descarta sin avisar.

## 4. Correo (mailer)
- `public/mailer.php` necesita un archivo `mail-config.php` que NO está en el repo (vive solo en el servidor). Debe definir: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_TO` y `TURNSTILE_SECRET`.
- Si el formulario falla en producción, lo primero es mirar el `error_log` del servidor, en la misma carpeta que `mailer.php`. El PHP escribe ahí el motivo.
- Para probar a mano: `curl -X POST https://estudiolumen.example/mailer.php -d "nombre=Prueba&email=a@b.co&mensaje=hola"` debe responder `{"ok":true}`.

## DNS (está en el panel del hosting, no en el repo)
- El correo es de Google Workspace: cinco registros MX de Google. `smtp.google.com` NO es un MX.
- Hay un solo registro SPF; si se agrega otro, el correo deja de llegar.

## Pendientes
- Agregar un sistema de reserva de sesiones (el cliente lo pidió en noviembre).
- Comprimir las fotos de la galería.

## Comandos
- `npm run check` valida la sintaxis del formulario.
- `npm run dev` levanta Vite.
