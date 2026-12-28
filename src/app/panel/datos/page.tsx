import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Local } from "@/menu";
import { crearSupabase } from "@/supabase";
import styles from "../panel.module.css";
import { FormularioDatos } from "./formulario";

export const metadata: Metadata = { title: "Datos del local | Menuzo" };

export default async function Datos() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const { data: local, error } = await supabase
    .from("locales")
    .select("nombre, descripcion, direccion, telefono, logo, horarios")
    .maybeSingle()
    .overrideTypes<
      Pick<Local, "nombre" | "descripcion" | "direccion" | "telefono" | "logo" | "horarios">,
      { merge: false }
    >();
  if (error) throw error;
  if (!local) redirect("/panel");

  return (
    <main className={styles.pagina}>
      <h1>Datos del local</h1>
      <p>Es lo que ven tus clientes arriba y abajo del menú.</p>
      <FormularioDatos local={local} />
    </main>
  );
}
