import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import { crearSupabase } from "@/supabase";
import { buscarColores } from "../../colores";
import styles from "../../panel.module.css";
import { agregarProducto } from "../acciones";
import { FormularioProducto } from "../formulario";

export const metadata: Metadata = { title: "Agregar producto | Menuzo" };

export default async function NuevoProducto() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: categorias, error }, colores] = await Promise.all([
    supabase.from("categorias").select("id, nombre").order("orden"),
    buscarColores(supabase),
  ]);
  if (error) throw error;
  if (categorias.length === 0) redirect("/panel");

  return (
    <Marco apartado="/panel" conSesion colores={colores}>
      <main className={`${styles.pagina} ${styles.angosta}`}>
        <h1>Agregar producto</h1>
        <FormularioProducto accion={agregarProducto} categorias={categorias} />
      </main>
    </Marco>
  );
}
