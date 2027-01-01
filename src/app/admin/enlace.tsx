"use client";

import { startTransition, useActionState, useState } from "react";
import { HORAS_ENLACE } from "@/enlaces";
import styles from "../panel/panel.module.css";
import { type Acceso, crearEnlace } from "./acciones";

type Props = { local: { id: string; nombre: string; email: string | null } };

export function CrearEnlace({ local }: Props) {
  const [estado, enviar, enviando] = useActionState(crearEnlace.bind(null, local.id), null);
  const creado = estado && "acceso" in estado ? estado : null;

  return (
    <>
      <form
        className={styles.formulario}
        onSubmit={(evento) => {
          // Enviarlo así conserva el email si hay algo para corregir.
          evento.preventDefault();
          const datos = new FormData(evento.currentTarget);
          startTransition(() => enviar(datos));
        }}
      >
        {!local.email && !creado && (
          <label>
            Email del local
            <input name="email" type="email" autoComplete="off" required />
          </label>
        )}
        {estado && "error" in estado && (
          <p role="alert" className={styles.error}>
            {estado.error}
          </p>
        )}
        <button disabled={enviando}>
          {enviando ? "Creando…" : creado ? "Crear otro enlace" : "Crear enlace"}
        </button>
      </form>
      {creado && <Enlace acceso={creado.acceso} vence={creado.vence} nombre={local.nombre} />}
    </>
  );
}

type PropsEnlace = { acceso: Acceso; vence: number; nombre: string };

function Enlace({ acceso, vence, nombre }: PropsEnlace) {
  const [copiado, setCopiado] = useState(false);
  const parametros = new URLSearchParams({
    tipo: acceso.tipo,
    token: acceso.token,
    vence: String(vence),
  });
  // Solo se muestra después de tocar el botón, así que siempre corre en el navegador.
  const enlace = `${window.location.origin}/panel/clave?${parametros}`;
  const mensaje = `Hola, este es el enlace para elegir la contraseña del panel de ${nombre}: ${enlace}\n\nSirve una sola vez y vence en ${HORAS_ENLACE} horas. Tu usuario es ${acceso.email}.`;

  return (
    <div className={`${styles.enlaceNuevo} aparece`} role="status">
      <p>Enlace para {acceso.email}. Sirve una sola vez y vence en {HORAS_ENLACE} horas.</p>
      <input readOnly value={enlace} aria-label="Enlace" onFocus={(e) => e.target.select()} />
      <div className={styles.acciones}>
        <a
          className={styles.secundario}
          href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noreferrer"
        >
          Enviar por WhatsApp
        </a>
        <button
          type="button"
          className={styles.secundario}
          onClick={async () => {
            await navigator.clipboard.writeText(mensaje);
            setCopiado(true);
          }}
        >
          {copiado ? "Copiado" : "Copiar mensaje"}
        </button>
      </div>
    </div>
  );
}
