// Envío del formulario de contacto.
// Ver CLAUDE.md §4 para las constantes que necesita el servidor.

// Estado del botón. No leer la clase del DOM: se pierde si el formulario se vuelve a pintar.
export const ENVIANDO = 'enviando'
export const HONEYPOT = 'sitio_web'
const DESTINO = '/mailer.php'

export async function enviar(form, boton) {
  const datos = new FormData(form)
  if (datos.get(HONEYPOT)) return { ok: true } // bot: se descarta sin avisar
  boton.classList.add(ENVIANDO)
  try {
    const r = await fetch(DESTINO, { method: 'POST', body: datos })
    return await r.json()
  } finally {
    boton.classList.remove(ENVIANDO)
  }
}
