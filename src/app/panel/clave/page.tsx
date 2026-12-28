import type { Metadata } from "next";
import styles from "../panel.module.css";
import { FormularioClave } from "./formulario";

export const metadata: Metadata = {
  title: "Elegir contraseña | Menuzo",
  // El enlace lleva un código secreto: que no viaje a otros sitios ni a buscadores.
  referrer: "no-referrer",
  robots: { index: false },
};

export default async function Clave({ searchParams }: PageProps<"/panel/clave">) {
  const { tipo, token } = await searchParams;

  return (
    <main className={styles.pagina}>
      {typeof tipo === "string" && typeof token === "string" ? (
        <>
          <h1>Elegí tu contraseña</h1>
          <p>Usá al menos 8 caracteres. Solo vos la vas a saber: en Menuzo no la vemos.</p>
          <FormularioClave tipo={tipo} token={token} />
        </>
      ) : (
        <>
          <h1>Este enlace está incompleto</h1>
          <p>Abrilo de nuevo desde el mensaje o pedile uno nuevo a Menuzo.</p>
        </>
      )}
    </main>
  );
}
