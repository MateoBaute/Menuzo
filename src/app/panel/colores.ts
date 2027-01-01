import { esColor } from "@/colores";
import type { crearSupabase } from "@/supabase";

export type EstadoColores = { error: string } | { guardados: true } | null;

/** Los dos colores que manda ElegirColores, o null si alguno no sirve. */
export function leerColores(datos: FormData) {
  const color_principal = String(datos.get("principal") ?? "");
  const color_acento = String(datos.get("acento") ?? "");
  return esColor(color_principal) && esColor(color_acento)
    ? { color_principal, color_acento }
    : null;
}

/** Los colores del local de quien entró, para pasárselos a Marco. */
export async function buscarColores(supabase: Awaited<ReturnType<typeof crearSupabase>>) {
  // Los permisos de la base hacen que cada administrador reciba solo su local.
  const { data, error } = await supabase
    .from("locales")
    .select("color_principal, color_acento")
    .maybeSingle();
  // Sin los colores, el panel se ve con los de Menuzo pero funciona igual.
  if (error) console.error("No se pudieron leer los colores del local:", error);
  return data;
}
