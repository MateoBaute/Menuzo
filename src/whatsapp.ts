/**
 * El número como lo pide WhatsApp: con código de país y sin signos. Devuelve null si no
 * se puede asegurar que sea un celular. Un número de otro país, o un fijo que usa
 * WhatsApp, tiene que estar escrito con "+" y su código de país.
 */
export function numeroWhatsApp(telefono: string | null) {
  const escrito = (telefono ?? "").trim();
  // Un celular uruguayo se escribe 099 123 456, y a veces sin el 0 o con el 598.
  const digitos = escrito.replace(/[\s().-]/g, "");
  const uruguayo = /^(?:\+?598)?0?(9\d{7})$/.exec(digitos);
  if (uruguayo) return `598${uruguayo[1]}`;
  // Con el código de Uruguay solo queda el fijo, de 8 números. Lo demás es un celular mal escrito.
  if (/^\+598(?![24]\d{7}$)/.test(digitos)) return null;
  const internacional = /^\+([1-9]\d{7,14})$/.exec(digitos);
  return internacional ? internacional[1] : null;
}

export const NUMERO_INVALIDO =
  "Revisá el número de WhatsApp. Escribilo como 099 123 456 o, si es de otro país, con + y el código del país.";

/** Abre WhatsApp con el mensaje escrito para ese número. */
export function enlaceWhatsApp(numero: string, mensaje: string) {
  // No se usa wa.me: al pasar a esta misma dirección, rompe los emojis.
  return `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje)}`;
}
