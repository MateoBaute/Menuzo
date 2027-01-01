"use client";

import { startTransition, useActionState } from "react";
import styles from "../panel.module.css";
import { comprobarCodigo, enviarCodigo } from "./acciones";

/** `pendiente`: ya se mandó un código y todavía no venció. */
type Props = { email: string; verificado: boolean; pendiente: boolean };

export function VerificarMail({ email, verificado, pendiente }: Props) {
  const [envio, enviar, enviando] = useActionState(enviarCodigo, null);
  const [revision, comprobar, comprobando] = useActionState(comprobarCodigo, null);

  if (verificado) {
    return (
      <p className={styles.mail} role="status">
        {email} <strong className={styles.verificado}>✓ Verificado</strong>
      </p>
    );
  }

  return (
    <div className={`${styles.desplegable} ${styles.verificar}`}>
      {/* Después de pedir el código queda abierto, para poder escribirlo. */}
      <details open={pendiente}>
        <summary>
          <strong>Verificar tu mail</strong>
          <span>Opcional</span>
        </summary>
          <p className={styles.mail}>
            Entrás con <strong>{email}</strong>.{" "}
            {pendiente
              ? "Te mandamos un código a ese mail. Vence en 15 minutos. Si no lo ves, buscalo en Spam."
              : "Todavía no está verificado. Te mandamos un código para confirmar que es tuyo."}
          </p>
          {pendiente && (
            <form
              className={styles.formulario}
              onSubmit={(evento) => {
                // Enviarlo así conserva lo escrito si hay algo para corregir.
                evento.preventDefault();
                const datos = new FormData(evento.currentTarget);
                startTransition(() => comprobar(datos));
              }}
            >
              <label>
                Código de 6 números
                <input
                  name="codigo"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={7}
                  required
                />
              </label>
              {revision?.error && (
                <p role="alert" className={styles.error}>
                  {revision.error}
                </p>
              )}
              <button disabled={comprobando}>{comprobando ? "Revisando…" : "Verificar"}</button>
            </form>
          )}
          <form action={enviar} className={pendiente ? styles.confirmar : styles.formulario}>
            {envio?.error && (
              <p role="alert" className={styles.error}>
                {envio.error}
              </p>
            )}
            <button className={pendiente ? styles.secundario : undefined} disabled={enviando}>
              {enviando ? "Enviando…" : pendiente ? "Mandar otro código" : "Mandarme un código"}
            </button>
          </form>
      </details>
    </div>
  );
}
