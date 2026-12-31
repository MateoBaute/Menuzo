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

  const [{ data: local, error }, verificacion, deTelefono, menuzo] = await Promise.all([
    supabase
      .from("locales")
      .select("nombre, descripcion, direccion, telefono, logo, horarios")
      .maybeSingle()
      .overrideTypes<
        Pick<Local, "nombre" | "descripcion" | "direccion" | "telefono" | "logo" | "horarios">,
        { merge: false }
      >(),
    supabase.from("verificaciones_mail").select("email, vence_en, verificado_en").maybeSingle(),
    supabase.from("verificaciones_telefono").select("codigo, verificado_en").maybeSingle(),
    supabase.rpc("whatsapp_de_menuzo"),
  ]);
  if (error) throw error;
  if (!local) redirect("/panel");
  // Si esto falla, los datos del local se tienen que poder cambiar igual.
  if (verificacion.error) console.error("No se pudo leer la verificación:", verificacion.error);
  const errorTelefono = deTelefono.error ?? menuzo.error;
  if (errorTelefono) console.error("No se pudo leer la verificación del teléfono:", errorTelefono);

  // Sin el número de Menuzo no hay a quién mandarle el código.
  const destino = numeroWhatsApp(menuzo.data);
  const telefonoVerificado = Boolean(deTelefono.data?.verificado_en);

  const email = sesion.claims.email;
  // Si cambió de mail, lo que verificó antes no cuenta.
  const suya = verificacion.data?.email === email ? verificacion.data : null;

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
      {!errorTelefono && numeroWhatsApp(local.telefono) && (telefonoVerificado || destino) && (
        <section className={styles.categoria}>
          <h2>Tu WhatsApp</h2>
          {telefonoVerificado || !destino ? (
            <p className={styles.mail} role="status">
              {local.telefono} <strong className={styles.verificado}>✓ Verificado</strong>
            </p>
          ) : (
            <VerificarTelefono
              local={local.nombre}
              telefono={local.telefono ?? ""}
              destino={destino}
              codigo={deTelefono.data?.codigo}
            />
          )}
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
