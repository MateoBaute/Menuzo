"use server";

import { redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";

export type EstadoEntrada = { email: string; error: string } | null;

export async function entrar(_anterior: EstadoEntrada, datos: FormData): Promise<EstadoEntrada> {
  const email = String(datos.get("email") ?? "").trim();
  const password = String(datos.get("password") ?? "");

  const supabase = await crearSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const datosIncorrectos = error.code === "invalid_credentials";
    if (!datosIncorrectos) console.error("No se pudo iniciar sesión:", error);
    return {
      email,
      error: datosIncorrectos
        ? "El email o la contraseña no son correctos."
        : "No pudimos iniciar sesión. Probá de nuevo en unos minutos.",
    };
  }
  redirect("/panel");
}

export async function salir() {
  const supabase = await crearSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/panel/entrar");
}
