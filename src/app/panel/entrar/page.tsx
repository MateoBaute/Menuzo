import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import { crearSupabase } from "@/supabase";
import styles from "../panel.module.css";
import { Formulario } from "./formulario";

export const metadata: Metadata = { title: "Entrar al panel | Menuzo" };

export default async function Entrar() {
  const supabase = await crearSupabase();
  const { data } = await supabase.auth.getClaims();
  if (data) redirect("/panel");

  return (
    <Marco>
      <main className={`${styles.pagina} ${styles.acceso}`}>
        <h1>Entrar al panel</h1>
        <p>Usá el email y la contraseña de tu local.</p>
        <Formulario />
        <p className={styles.ayuda}>
          ¿Olvidaste tu contraseña? Pedile a Menuzo un enlace para elegir una nueva.
        </p>
      </main>
    </Marco>
  );
}
