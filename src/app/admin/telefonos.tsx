"use client";

import { startTransition, useActionState } from "react";
import { enlaceWhatsApp, numeroWhatsApp } from "@/whatsapp";
import styles from "../panel/panel.module.css";
import { aprobarTelefono, guardarWhatsApp, quitarVerificacion } from "./acciones";
import { Aviso } from "./formularios";

export type Verificacion = {
  local_id: string;
  telefono: string;
  codigo: string;
  verificado_en: string | null;
};

export function TelefonoPendiente({ nombre, pedido }: { nombre: string; pedido: Verificacion }) {
  const { local_id, telefono, codigo } = pedido;
  const [aprobado, aprobar, aprobando] = useActionState(
    aprobarTelefono.bind(null, local_id, codigo),
    null,
  );
  const [rechazado, rechazar, rechazando] = useActionState(
    quitarVerificacion.bind(null, local_id, codigo),
    null,
  );
  const enCurso = aprobando || rechazando;

  return (
    <li className={styles.pendiente}>
      <h3>{nombre}</h3>
      <p>
        {telefono}. Código: <strong>{codigo}</strong>
      </p>
      <Aviso estado={aprobado ?? rechazado} />
      <div className={styles.acciones}>
        <a
          className={styles.secundario}
          href={enlaceWhatsApp(numeroWhatsApp(telefono), "")}
          target="_blank"
          rel="noreferrer"
        >
          Abrir su chat
        </a>
        <form action={aprobar}>
          <button className={styles.secundario} disabled={enCurso} aria-label={`Aprobar ${nombre}`}>
            {aprobando ? "Aprobando…" : "Aprobar"}
          </button>
        </form>
        <form action={rechazar}>
          <button className={styles.secundario} disabled={enCurso} aria-label={`Rechazar ${nombre}`}>
            {rechazando ? "Rechazando…" : "Rechazar"}
          </button>
        </form>
      </div>
    </li>
  );
}

export function QuitarVerificacion({ local_id, codigo }: { local_id: string; codigo: string }) {
  const [estado, quitar, quitando] = useActionState(
    quitarVerificacion.bind(null, local_id, codigo),
    null,
  );
  return (
    <form action={quitar} className={styles.acciones}>
      <Aviso estado={estado} />
      <button className={styles.secundario} disabled={quitando}>
        {quitando ? "Guardando…" : "Quitar la verificación"}
      </button>
    </form>
  );
}

export function MiWhatsApp({ whatsapp }: { whatsapp: string | null }) {
  const [estado, enviar, enviando] = useActionState(guardarWhatsApp, null);
  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        // Enviarlo así conserva lo escrito si hay algo para corregir.
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <label>
        Tu celular con WhatsApp
        <input
          name="whatsapp"
          type="tel"
          placeholder="099 123 456"
          defaultValue={whatsapp ?? ""}
          maxLength={40}
          required
        />
      </label>
      <Aviso estado={estado} />
      <button disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
