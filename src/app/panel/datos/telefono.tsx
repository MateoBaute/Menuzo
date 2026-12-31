"use client";

import { useActionState } from "react";
import { enlaceWhatsApp } from "@/whatsapp";
import styles from "../panel.module.css";
import { pedirVerificacion } from "./acciones";

type Props = {
  local: string;
  telefono: string;
  /** El número de quien maneja Menuzo, que recibe el código. */
  destino: string;
  /** Falta mientras el local no haya pedido verificar. */
  codigo?: string;
};

export function VerificarTelefono({ local, telefono, destino, codigo }: Props) {
  const [estado, pedir, pidiendo] = useActionState(pedirVerificacion, null);

  if (codigo) {
    const mensaje = `Hola, soy de ${local}. Mi código para verificar este WhatsApp en Menuzo es ${codigo}.`;
    return (
      <>
        <p className={styles.mail}>
          Tu código es <strong>{codigo}</strong>. Mandalo desde el WhatsApp del{" "}
          <strong>{telefono}</strong>, que es el que estás verificando. Cuando lo revisemos, acá vas
          a ver que quedó verificado.
        </p>
        <a
          className={styles.agregar}
          href={enlaceWhatsApp(destino, mensaje)}
          target="_blank"
          rel="noreferrer"
        >
          Mandar el código por WhatsApp
        </a>
      </>
    );
  }

  return (
    <>
      <p className={styles.mail}>
        Los pedidos te llegan al <strong>{telefono}</strong>. Todavía no está verificado. Te damos un
        código para que nos lo mandes desde ese WhatsApp.
      </p>
      <form action={pedir} className={styles.formulario}>
        {estado?.error && (
          <p role="alert" className={styles.error}>
            {estado.error}
          </p>
        )}
        <button disabled={pidiendo}>{pidiendo ? "Un momento…" : "Verificar mi WhatsApp"}</button>
      </form>
    </>
  );
}
