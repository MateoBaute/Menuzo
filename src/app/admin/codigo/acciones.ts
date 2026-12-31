"use server";

import { redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";

export type Clave = { qr: string; secreto: string; enlace: string };
export type EstadoClave = { error: string } | { clave: Clave } | null;
export type EstadoCodigo = { error: string } | null;

/** Crea la clave que se guarda en la app de códigos. No vale hasta escribir el primer código. */
export async function crearClave(): Promise<EstadoClave> {
  const supabase = await crearSupabase();
  const { data: factores, error: alLeer } = await supabase.auth.mfa.listFactors();
  if (alLeer) return fallo("No se pudieron leer los factores:", alLeer);
  if (factores.totp.length > 0) redirect("/admin/codigo");

  // Una clave que quedó a medio activar ya no sirve: la reemplaza la nueva.
  for (const { id } of factores.all) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    if (error) return fallo("No se pudo borrar la clave a medio activar:", error);
  }

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "Menuzo" });
  if (error) return fallo("No se pudo crear la clave:", error);
  const { qr_code, secret, uri } = data.totp;
  return { clave: { qr: qr_code, secreto: secret, enlace: uri } };
}

/** Revisa el código. El primero activa la clave; los demás completan la entrada al panel. */
export async function verificarCodigo(
  _anterior: EstadoCodigo,
  datos: FormData,
): Promise<EstadoCodigo> {
  const code = String(datos.get("codigo") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "El código tiene 6 números." };

  const supabase = await crearSupabase();
  const { data: factores, error: alLeer } = await supabase.auth.mfa.listFactors();
  if (alLeer) return fallo("No se pudieron leer los factores:", alLeer);
  const factor = factores.totp[0] ?? factores.all[0];
  if (!factor) return { error: "Primero creá la clave." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error?.code === "mfa_verification_failed") {
    return { error: "Ese código no es correcto o ya cambió. Probá con el que ves ahora." };
  }
  if (error) return fallo("No se pudo revisar el código:", error);
  redirect("/admin");
}

function fallo(detalle: string, error: unknown) {
  console.error(detalle, error);
  return { error: "Algo falló. Probá de nuevo en unos minutos." };
}
