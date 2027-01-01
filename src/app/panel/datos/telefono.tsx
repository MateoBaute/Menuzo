"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import styles from "../panel.module.css";
import { comprobarSms, enviarSms, prepararSms } from "./acciones";
import { abrirCaptcha } from "./captcha";

/** `pendiente`: ya se mandó un código y todavía no venció. */
type Props = { telefono: string; verificado: boolean; pendiente: boolean };

const SIN_CAPTCHA = "No pudimos comprobar que no sos un robot. Revisá tu conexión y probá de nuevo.";

export function VerificarTelefono({ telefono, verificado, pendiente }: Props) {
  const lugarCaptcha = useRef<HTMLDivElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [falla, setFalla] = useState<string | null>(null);
  const [envio, enviar, enviando] = useActionState(enviarSms, null);
  const [revision, comprobar, comprobando] = useActionState(comprobarSms, null);

  if (verificado) {
    return (
      <p className={styles.mail} role="status">
        {telefono} <strong className={styles.verificado}>✓ Verificado</strong>
      </p>
    );
  }

  async function pedirCodigo() {
    setFalla(null);
    setPreparando(true);
    try {
      const respuesta = await prepararSms();
      if ("error" in respuesta) {
        setFalla(respuesta.error);
      } else if (lugarCaptcha.current) {
        await abrirCaptcha(
          lugarCaptcha.current,
          respuesta.captcha,
          (captcha) => startTransition(() => enviar(captcha)),
          () => setFalla(SIN_CAPTCHA),
        );
      }
    } catch {
      setFalla(SIN_CAPTCHA);
    }
    setPreparando(false);
  }

  const error = falla ?? envio?.error;
  const ocupado = preparando || enviando;

  return (
    <>
      <p className={styles.mail}>
        Los pedidos te llegan al <strong>{telefono}</strong>.{" "}
        {pendiente
          ? "Te mandamos un código por SMS a ese número. Vence en 10 minutos."
          : "Todavía no está verificado. Te mandamos un código por SMS para confirmar que es tuyo."}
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
      <div className={pendiente ? styles.confirmar : styles.formulario}>
        {error && !ocupado && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <button
          type="button"
          className={pendiente ? styles.secundario : undefined}
          disabled={ocupado}
          onClick={pedirCodigo}
        >
          {ocupado ? "Enviando…" : pendiente ? "Mandar otro código" : "Mandarme un SMS"}
        </button>
      </div>
      <div ref={lugarCaptcha} />
    </>
  );
}
