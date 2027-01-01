"use client";

import { startTransition, useActionState, useState } from "react";
import styles from "../../panel/panel.module.css";
import { type Clave, crearClave, verificarCodigo } from "./acciones";

export function FormularioCodigo({ boton }: { boton: string }) {
  const [estado, enviar, enviando] = useActionState(verificarCodigo, null);
  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <label>
        Código de 6 números
        <input name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
      </label>
      {estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      <button disabled={enviando}>{enviando ? "Revisando…" : boton}</button>
    </form>
  );
}

/** `pendiente`: ya se creó una clave, pero falta escribir el primer código. */
export function Activar({ pendiente }: { pendiente: boolean }) {
  const [estado, crear, creando] = useActionState(crearClave, null);
  const clave = estado && "clave" in estado ? estado.clave : null;

  return (
    <>
      {clave && <DatosClave clave={clave} />}
      {/* En el celular, el navegador puede recargar la página al volver de la app de códigos. */}
      {!clave && pendiente && (
        <p className={styles.ayuda}>
          Si ya agregaste Menuzo a Google Authenticator, escribí el código que te muestra. Si no,
          creá otra clave y borrá de la app la anterior.
        </p>
      )}
      {(clave || pendiente) && <FormularioCodigo boton="Activar y entrar" />}
      <form action={crear} className={pendiente ? styles.confirmar : styles.formulario}>
        {estado && "error" in estado && (
          <p role="alert" className={styles.error}>
            {estado.error}
          </p>
        )}
        {!clave && (
          <button className={pendiente ? styles.secundario : undefined} disabled={creando}>
            {creando ? "Creando…" : pendiente ? "Crear otra clave" : "Empezar"}
          </button>
        )}
      </form>
    </>
  );
}

function DatosClave({ clave }: { clave: Clave }) {
  const [copiada, setCopiada] = useState(false);
  return (
    <>
      <section className={styles.categoria}>
        <h2>Desde una computadora</h2>
        <p>En Google Authenticator tocá + y escaneá este código QR.</p>
        <img className={styles.qr} src={clave.qr} alt="Código QR con la clave" width={200} height={200} />
      </section>
      <section className={styles.categoria}>
        <h2>Desde este mismo celular</h2>
        <p>
          Copiá la clave. En Google Authenticator tocá +, elegí ingresar la clave y pegala. De nombre
          poné Menuzo.
        </p>
        <p className={styles.nota}>
          En iPhone, el botón de abrir la app puede abrir Contraseñas en vez de Google Authenticator. Si pasa eso,
          copiá la clave.
        </p>
        <div className={styles.enlaceNuevo}>
          <input
            readOnly
            value={clave.secreto}
            aria-label="Clave"
            onFocus={(evento) => evento.target.select()}
          />
          <div className={styles.acciones}>
            <button
              type="button"
              className={styles.secundario}
              onClick={async () => {
                await navigator.clipboard.writeText(clave.secreto);
                setCopiada(true);
              }}
            >
              {copiada ? "Copiada" : "Copiar clave"}
            </button>
            <a className={styles.secundario} href={clave.enlace}>
              Abrir en mi app de códigos
            </a>
          </div>
        </div>
      </section>
      <section className={styles.categoria}>
        <h2>Escribí el código</h2>
        <p>Es el que te muestra la app para Menuzo. Cambia cada 30 segundos.</p>
      </section>
    </>
  );
}
