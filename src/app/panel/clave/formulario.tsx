"use client";

import { startTransition, useActionState } from "react";
import styles from "../panel.module.css";
import { elegirClave } from "./acciones";

export function FormularioClave({ tipo, token }: { tipo: string; token: string }) {
  const [estado, enviar, enviando] = useActionState(elegirClave.bind(null, tipo, token), null);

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
        Contraseña nueva
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </label>
      <label>
        Repetila
        <input
          name="repetida"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          required
        />
      </label>
      {estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      <button disabled={enviando || estado?.vencido}>
        {enviando ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
