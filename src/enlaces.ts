/** Cuánto duran los enlaces de acceso. Tiene que coincidir con "Email OTP expiration" en Supabase. */
export const HORAS_ENLACE = 3;

/** Cuándo vence un enlace creado ahora. */
export function calcularVencimiento() {
  return Date.now() + HORAS_ENLACE * 60 * 60 * 1000;
}
