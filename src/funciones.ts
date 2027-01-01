import { FunctionsHttpError } from "@supabase/supabase-js";
import { crearSupabase } from "./supabase";

/** Llama a una función de Supabase con la sesión de quien hace el pedido. */
export async function llamarFuncion<T>(
  nombre: "accesos" | "verificar-mail" | "verificar-telefono",
  cuerpo: Record<string, unknown>,
): Promise<{ datos: T } | { error: string }> {
  const supabase = await crearSupabase();
  const { data, error } = await supabase.functions.invoke<T>(nombre, { body: cuerpo });
  if (!error && data) return { datos: data };
  // Con estos códigos, la función explica qué pasó.
  if (error instanceof FunctionsHttpError && [400, 404, 409, 429].includes(error.context.status)) {
    const { error: motivo } = await error.context.json();
    if (typeof motivo === "string") return { error: motivo };
  }
  console.error(`Falló "${cuerpo.accion}" en ${nombre}:`, error);
  return { error: "Algo falló. Probá de nuevo." };
}
