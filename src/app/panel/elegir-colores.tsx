"use client";

import { type ReactNode, startTransition, useActionState, useState } from "react";
import { Despliegue } from "@/app/animaciones";
import temas from "@/app/colores.module.css";
import { COMBINACIONES, variablesDeColores } from "@/colores";
import type { EstadoColores } from "./colores";
import styles from "./panel.module.css";

type Colores = { principal: string; acento: string };

const PROPIA = "Personalizado";

/** Un círculo con los dos colores. */
function Par({ principal, acento }: Colores) {
  return (
    <span
      className={styles.par}
      style={{ background: `linear-gradient(135deg, ${principal} 50%, ${acento} 50%)` }}
    />
  );
}

type Props = {
  local: { color_principal: string; color_acento: string };
  accion: (anterior: EstadoColores, datos: FormData) => Promise<EstadoColores>;
  /** El aviso de que se guardaron. */
  children: ReactNode;
};

export function ElegirColores({ local, accion, children }: Props) {
  const guardados = { principal: local.color_principal, acento: local.color_acento };
  const [estado, enviar, enviando] = useActionState(accion, null);
  const [colores, setColores] = useState<Colores>(guardados);
  const [elegida, setElegida] = useState(
    () =>
      COMBINACIONES.find(
        ({ principal, acento }) =>
          principal === guardados.principal.toLowerCase() &&
          acento === guardados.acento.toLowerCase(),
      )?.nombre ?? PROPIA,
  );
  const { principal, acento } = colores;
  const sinCambios = principal === guardados.principal && acento === guardados.acento;

  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        // Enviarlo así evita que React vacíe el formulario al guardar.
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <div>
        <fieldset className={styles.combinaciones} aria-label="Combinación de colores">
          {COMBINACIONES.map(({ nombre, ...par }) => (
            <label key={nombre}>
              <input
                type="radio"
                name="combinacion"
                checked={elegida === nombre}
                onChange={() => {
                  setElegida(nombre);
                  setColores(par);
                }}
              />
              <Par {...par} />
              {nombre}
            </label>
          ))}
          <label className={styles.propia}>
            <input
              type="radio"
              name="combinacion"
              checked={elegida === PROPIA}
              onChange={() => setElegida(PROPIA)}
            />
            <Par {...colores} />
            {PROPIA}
          </label>
        </fieldset>

        <Despliegue abierto={elegida === PROPIA}>
          <div className={styles.propios}>
            <label>
              Color principal
              <input
                type="color"
                value={principal}
                onChange={(evento) => setColores({ ...colores, principal: evento.target.value })}
              />
            </label>
            <label>
              Segundo color
              <input
                type="color"
                value={acento}
                onChange={(evento) => setColores({ ...colores, acento: evento.target.value })}
              />
            </label>
          </div>
        </Despliegue>
      </div>
      <input type="hidden" name="principal" value={principal} />
      <input type="hidden" name="acento" value={acento} />

      <div className={styles.muestras} style={variablesDeColores(principal, acento)}>
        <Muestra titulo="En tema claro" tema={temas.claro} />
        <Muestra titulo="En tema oscuro" tema={temas.oscuro} />
      </div>

      {estado && "error" in estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      {estado && "guardados" in estado && sinCambios && !enviando && (
        <p role="status" className={styles.guardado}>
          {children}
        </p>
      )}
      <button disabled={enviando}>{enviando ? "Guardando…" : "Guardar colores"}</button>
    </form>
  );
}

/** Un pedacito del menú, para ver los colores antes de guardarlos. */
function Muestra({ titulo, tema }: { titulo: string; tema: string }) {
  return (
    <figure>
      <figcaption>{titulo}</figcaption>
      <div className={`${tema} ${styles.muestra}`} aria-hidden="true">
        <span>Pizzas</span>
        <div>
          <p>
            Muzzarella
            <small>$ 320</small>
          </p>
          <b>+</b>
        </div>
      </div>
    </figure>
  );
}
