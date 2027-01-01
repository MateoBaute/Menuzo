import type { Metadata } from "next";
import { Marco } from "@/app/marco";
import styles from "../panel.module.css";
import { FormularioClave } from "./formulario";
import { EnlaceVencido } from "./vencido";

export const metadata: Metadata = {
  title: "Elegir contraseña | Menuzo",
  // El enlace lleva un código secreto: que no viaje a otros sitios ni a buscadores.
  referrer: "no-referrer",
  robots: { index: false },
};

export default async function Clave({ searchParams }: PageProps<"/panel/clave">) {
  const { tipo, token, vence } = await searchParams;
  // Solo sirve para avisar al abrirlo: quien rechaza un enlace vencido es Supabase, al guardar.
  const vencido = Number(vence) < Date.now();

  return (
    <Marco>
      <main className={`${styles.pagina} ${styles.acceso}`}>
        {vencido ? (
          <EnlaceVencido />
        ) : typeof tipo === "string" && typeof token === "string" ? (
          <FormularioClave tipo={tipo} token={token} />
        ) : (
          <>
            <h1>Este enlace está incompleto</h1>
            <p>Abrilo de nuevo desde el mensaje o pedile uno nuevo a Menuzo.</p>
          </>
        )}
      </main>
    </Marco>
  );
}
