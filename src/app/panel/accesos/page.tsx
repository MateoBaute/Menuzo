import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";
import styles from "../panel.module.css";
import { CrearEnlace } from "./enlace";

export const metadata: Metadata = { title: "Accesos de los locales | Menuzo" };

type Local = { id: string; nombre: string; email: string | null };

export default async function Accesos() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const { data: dueno } = await supabase.from("duenos").select("usuario_id").maybeSingle();
  if (!dueno) notFound();

  const { data: locales, error } = await supabase.functions.invoke<Local[]>("accesos", {
    body: { accion: "listar" },
  });
  if (error || !locales) throw error;

  return (
    <main className={styles.pagina}>
      <Link href="/panel" className={styles.volver}>
        Volver al panel
      </Link>
      <h1>Accesos de los locales</h1>
      <p>
        Creá un enlace y mandáselo al local para que elija su contraseña. Sirve también si se la
        olvidó. Vos nunca la ves.
      </p>
      <ul className={styles.categoria}>
        {locales.map((local) => (
          <li key={local.id} className={styles.desplegable}>
            <details>
              <summary>
                <strong>{local.nombre}</strong>
                <span>{local.email ?? "Sin usuario"}</span>
              </summary>
              <CrearEnlace local={local} />
            </details>
          </li>
        ))}
      </ul>
    </main>
  );
}
