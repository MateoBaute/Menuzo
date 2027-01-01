import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Local } from "@/menu";
import { crearSupabase } from "@/supabase";
import { numeroWhatsApp } from "@/whatsapp";
import styles from "../panel.module.css";
import { FormularioDatos } from "./formulario";
import { VerificarMail } from "./mail";
import { VerificarTelefono } from "./telefono";

export const metadata: Metadata = { title: "Datos del local | Menuzo" };

export default async function Datos() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: local, error }, verificacion, deTelefono] = await Promise.all([
    supabase
      .from("locales")
      .select("nombre, descripcion, direccion, telefono, logo, horarios")
      .maybeSingle()
      .overrideTypes<
        Pick<Local, "nombre" | "descripcion" | "direccion" | "telefono" | "logo" | "horarios">,
        { merge: false }
      >(),
    supabase.from("verificaciones_mail").select("email, vence_en, verificado_en").maybeSingle(),
    supabase
      .from("verificaciones_telefono")
      .select("telefono, vence_en, verificado_en")
      .maybeSingle(),
  ]);
  if (error) throw error;
  if (!local) redirect("/panel");
  // Si esto falla, los datos del local se tienen que poder cambiar igual.
  if (verificacion.error) console.error("No se pudo leer la verificación:", verificacion.error);
  if (deTelefono.error) console.error("No se pudo leer la verificación:", deTelefono.error);

  const email = sesion.claims.email;
  // Si cambió de mail, lo que verificó antes no cuenta.
  const suya = verificacion.data?.email === email ? verificacion.data : null;

  // Los SMS van solo a celulares uruguayos.
  const numero = numeroWhatsApp(local.telefono);
  const verificable = numero?.startsWith("5989") && !deTelefono.error;
  const delTelefono = deTelefono.data?.telefono === `+${numero}` ? deTelefono.data : null;

  return (
    <main className={styles.pagina}>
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
      {verificable && (
        <section className={styles.categoria}>
          <h2>Tu WhatsApp</h2>
          <VerificarTelefono
            telefono={local.telefono ?? ""}
            verificado={Boolean(delTelefono?.verificado_en)}
            pendiente={delTelefono !== null && Date.parse(delTelefono.vence_en) > Date.now()}
          />
        </section>
      )}
      <section className={styles.categoria}>
        <h2>Datos del menú</h2>
        <p>Es lo que ven tus clientes arriba y abajo del menú.</p>
        <FormularioDatos local={local} />
      </section>
    </main>
  );
}
