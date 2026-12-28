"use client";

import { useActionState } from "react";
import { entrar } from "../acciones";
import styles from "../panel.module.css";

export function Formulario() {
  const [estado, accion, enviando] = useActionState(entrar, null);

  return (
    <form action={accion} className={styles.formulario}>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={estado?.email}
          required
        />
      </label>
      <label>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      <button disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
