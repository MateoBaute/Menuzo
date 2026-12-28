import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";
import { salir } from "./acciones";
import styles from "./panel.module.css";

export const metadata: Metadata = { title: "Panel | Menuzo" };

export default async function Panel() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  // Los permisos de la base hacen que cada administrador reciba solo su local.
  const { data: local, error } = await supabase
    .from("locales")
    .select("nombre, activo")
    .maybeSingle();
  if (error) throw error;

  return (
    <main className={styles.pagina}>
      {local ? (
        <>
          <h1>{local.nombre}</h1>
          <p>
            {local.activo
              ? "Entraste al panel de tu local. Pronto vas a poder cargar tus productos acá."
              : "Tu menú está en pausa y tus clientes no lo ven. Comunicate con Menuzo para activarlo."}
          </p>
        </>
      ) : (
        <>
          <h1>Todavía no tenés un local</h1>
          <p>Tu usuario no está unido a ningún local. Comunicate con Menuzo para que lo sumen.</p>
        </>
      )}
      <form action={salir} className={styles.formulario}>
        <button>Salir</button>
      </form>
    </main>
  );
}
