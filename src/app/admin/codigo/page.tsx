import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { salir } from "../../panel/acciones";
import styles from "../../panel/panel.module.css";
import { exigirDueno } from "../dueno";
import { Activar, FormularioCodigo } from "./formularios";

export const metadata: Metadata = { title: "Código de acceso | Menuzo", robots: { index: false } };

export default async function Codigo() {
  const { supabase, conCodigo } = await exigirDueno();
  if (conCodigo) redirect("/admin");

  const { data: factores, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;

  return (
    <main className={styles.pagina}>
      {factores.totp.length > 0 ? (
        <>
          <h1>Escribí tu código</h1>
          <p>Abrí Google Authenticator y copiá el código de Menuzo.</p>
          <FormularioCodigo boton="Entrar" />
        </>
      ) : (
        <>
          <h1>Protegé tu panel</h1>
          <p>
            Además de tu contraseña, vas a entrar con un código de tu celular. Instalá Google
            Authenticator antes de empezar. Se configura una sola vez.
          </p>
          <Activar pendiente={factores.all.length > 0} />
        </>
      )}
      <form action={salir} className={styles.salir}>
        <button className={styles.secundario}>Salir</button>
      </form>
    </main>
  );
}
