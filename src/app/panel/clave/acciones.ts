"use server";

import { redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";

export type EstadoClave = { error: string; vencido?: boolean; verificado?: boolean } | null;

const LARGO_MINIMO = 8;

export async function elegirClave(
  tipo: string,
  token: string,
  anterior: EstadoClave,
  datos: FormData,
): Promise<EstadoClave> {
  const password = String(datos.get("password") ?? "");
  const verificado = anterior?.verificado;
  if (password.length < LARGO_MINIMO) {
    return { error: `Usá al menos ${LARGO_MINIMO} caracteres.`, verificado };
  }
  if (password !== datos.get("repetida")) {
    return { error: "Las contraseñas no coinciden.", verificado };
  }

  const supabase = await crearSupabase();
  // El enlace se gasta recién acá, y no al abrirlo, porque WhatsApp lo abre para la vista previa.
  // Si ya se gastó en un intento anterior, la sesión quedó iniciada y alcanza con ella.
  if (!verificado) {
    const { error } = await supabase.auth.verifyOtp({
      type: tipo === "invite" ? "invite" : "recovery",
      token_hash: token,
    });
    if (error) {
      if (error.code !== "otp_expired") console.error("No se pudo usar el enlace:", error);
      return { error: "Este enlace ya se usó o venció. Pedile uno nuevo a Menuzo.", vencido: true };
    }
  }

  const { error } = await supabase.auth.updateUser({ password });
  // same_password: eligió la que ya tenía, así que no hay nada para cambiar.
  if (error && error.code !== "same_password") {
    if (error.code === "weak_password") {
      return { error: "Esa contraseña es muy fácil de adivinar. Probá con otra.", verificado: true };
    }
    console.error("No se pudo guardar la contraseña:", error);
    return { error: "No pudimos guardar la contraseña. Probá de nuevo.", verificado: true };
  }

  // Si alguien más había entrado con la contraseña anterior, queda afuera.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/panel");
}
