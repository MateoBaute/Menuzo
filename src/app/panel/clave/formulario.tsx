"use client";

import { startTransition, useActionState } from "react";
import styles from "../panel.module.css";
import { elegirClave } from "./acciones";
import { EnlaceVencido } from "./vencido";

export function FormularioClave({ tipo, token }: { tipo: string; token: string }) {
  const [estado, enviar, enviando] = useActionState(elegirClave.bind(null, tipo, token), null);

  // Venció con la página abierta, ya se usó o lo reemplazó uno más nuevo.
  if (estado?.vencido) return <EnlaceVencido />;

  return (
    <>
      <h1>Elegí tu contraseña</h1>
      <p>Usá al menos 8 caracteres. Solo vos la vas a saber: en Menuzo no la vemos.</p>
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
        <button disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar y entrar"}
        </button>
      </form>
    </>
  );
}
