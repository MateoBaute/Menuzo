"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { crearSupabase } from "@/supabase";

export type Acceso = { email: string; tipo: "invite" | "recovery"; token: string };
export type EstadoAcceso = { error: string } | { acceso: Acceso } | null;

// La función de Supabase revisa que quien pide el enlace sea dueño de Menuzo.
export async function crearEnlace(
  local_id: string,
  _anterior: EstadoAcceso,
  datos: FormData,
): Promise<EstadoAcceso> {
  const supabase = await crearSupabase();
  const { data, error } = await supabase.functions.invoke<Acceso>("accesos", {
    body: { accion: "enlace", local_id, email: datos.get("email") },
  });
  if (error || !data) {
    if (error instanceof FunctionsHttpError && [400, 409].includes(error.context.status)) {
      return { error: (await error.context.json()).error };
    }
    console.error("No se pudo crear el enlace:", error);
    return { error: "No pudimos crear el enlace. Probá de nuevo." };
  }
  return { acceso: data };
}
