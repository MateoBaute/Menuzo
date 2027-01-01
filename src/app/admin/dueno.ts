import { notFound, redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";

/** Deja pasar solo a quien maneja Menuzo, y dice si ya escribió el código de su celular. */
export async function exigirDueno() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const { data: dueno } = await supabase
    .from("duenos")
    .select("usuario_id, color_principal, color_acento")
    .maybeSingle();
  if (!dueno) notFound();

  // aal2: la sesión pasó por la contraseña y por el código.
  return { supabase, dueno, conCodigo: sesion.claims.aal === "aal2" };
}
