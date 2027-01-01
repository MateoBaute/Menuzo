import type { crearSupabase } from "@/supabase";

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
