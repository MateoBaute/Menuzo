import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import type { Local } from "@/menu";
import { crearSupabase } from "@/supabase";
import styles from "../panel.module.css";
import { FormularioColores } from "./colores";
import { FormularioDatos } from "./formulario";
import { VerificarMail } from "./mail";

export const metadata: Metadata = { title: "Datos del local | Menuzo" };

export default async function Datos() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: local, error }, verificacion] = await Promise.all([
    supabase
      .from("locales")
      .select("nombre, descripcion, direccion, telefono, logo, horarios, ruta, color_principal, color_acento")
      .maybeSingle()
      .overrideTypes<
        Omit<Local, "id" | "ejemplo"> & { ruta: string },
        { merge: false }
      >(),
    supabase.from("verificaciones_mail").select("email, vence_en, verificado_en").maybeSingle(),
  ]);
  if (error) throw error;
  if (!local) redirect("/panel");
  // Si esto falla, los datos del local se tienen que poder cambiar igual.
  if (verificacion.error) console.error("No se pudo leer la verificación:", verificacion.error);

  const email = sesion.claims.email;
  // Si cambió de mail, lo que verificó antes no cuenta.
  const suya = verificacion.data?.email === email ? verificacion.data : null;

  return (
    <Marco apartado="/panel/datos" conSesion>
      <main className={`${styles.pagina} ${styles.angosta}`}>
        <h1>Datos del local</h1>
        {email && !verificacion.error && (
          <section className={styles.categoria}>
            <h2>Tu mail</h2>
            <VerificarMail
              email={email}
              verificado={Boolean(suya?.verificado_en)}
              pendiente={suya !== null && Date.parse(suya.vence_en) > Date.now()}
            />
          </section>
        )}
        <section className={styles.categoria}>
          <h2>Colores del menú</h2>
          <p>Elegí una combinación o armá la tuya con dos colores.</p>
          <FormularioColores
            ruta={local.ruta}
            principal={local.color_principal}
            acento={local.color_acento}
          />
        </section>
        <section className={styles.categoria}>
          <h2>Datos del menú</h2>
          <p>Es lo que ven tus clientes arriba y abajo del menú.</p>
          <FormularioDatos local={local} />
        </section>
      </main>
    </Marco>
  );
}
