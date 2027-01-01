"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Lista } from "@/app/animaciones";
import type { Horario, Local } from "@/menu";
import { NUMERO_INVALIDO, numeroWhatsApp } from "@/whatsapp";
import { CampoFoto } from "../foto";
import styles from "../panel.module.css";
import { guardarDatos } from "./acciones";

type Props = {
  local: Pick<Local, "nombre" | "descripcion" | "direccion" | "telefono" | "logo" | "horarios">;
};

type Fila = Partial<Horario> & { clave: number };

/** Hace que el navegador marque el campo si el número no sirve. Si está vacío, lo marca "required". */
function revisarNumero(campo: HTMLInputElement | null) {
  campo?.setCustomValidity(campo.value && !numeroWhatsApp(campo.value) ? NUMERO_INVALIDO : "");
}

export function FormularioDatos({ local }: Props) {
  const [estado, enviar, enviando] = useActionState(guardarDatos, null);
  const [logo, setLogo] = useState<Blob | null>(null);
  const [filas, setFilas] = useState<Fila[]>(
    local.horarios.map((horario, clave) => ({ clave, ...horario })),
  );

  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        // Enviarlo así conserva lo escrito si hay algo para corregir.
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        if (logo) datos.set("foto", logo, "logo.jpg");
        startTransition(() => enviar(datos));
      }}
    >
      <label>
        Nombre
        <input name="nombre" defaultValue={local.nombre} maxLength={80} required />
      </label>
      <label>
        Descripción (opcional)
        <textarea name="descripcion" defaultValue={local.descripcion} maxLength={200} rows={2} />
      </label>
      <CampoFoto
        etiqueta={local.logo ? "Cambiar el logo (opcional)" : "Logo (opcional)"}
        actual={local.logo ?? undefined}
        alElegir={setLogo}
      />
      {local.logo && !logo && (
        <label className={styles.quitar}>
          <input type="checkbox" name="quitarLogo" />
          Quitar el logo
        </label>
      )}
      <label>
        Dirección (opcional)
        <input name="direccion" defaultValue={local.direccion} maxLength={150} />
      </label>
      <label id="whatsapp">
        Celular con WhatsApp
        <input
          ref={revisarNumero}
          onInput={(evento) => revisarNumero(evento.currentTarget)}
          name="telefono"
          type="tel"
          placeholder="099 123 456"
          defaultValue={local.telefono ?? ""}
          maxLength={40}
          required
          aria-describedby="ayuda-telefono"
        />
        <small id="ayuda-telefono" className={styles.nota}>
          Es obligatorio: a este número te llegan los pedidos. También lo ven tus clientes en el
          menú.
        </small>
      </label>

      <fieldset>
        <legend>Horarios</legend>
        <div>
          <Lista>
            {filas.map((fila, i) => (
              <div key={fila.clave} className={styles.horario}>
                <input
                  name="dias"
                  aria-label={`Días del horario ${i + 1}`}
                  placeholder="Lunes a viernes"
                  defaultValue={fila.dias}
                  maxLength={60}
                  required
                />
                <input
                  name="horas"
                  aria-label={`Horas del horario ${i + 1}`}
                  placeholder="8:00 a 20:00"
                  defaultValue={fila.horas}
                  maxLength={60}
                  required
                />
                <button
                  type="button"
                  className={styles.secundario}
                  aria-label={`Quitar el horario ${i + 1}`}
                  onClick={() => setFilas(filas.filter(({ clave }) => clave !== fila.clave))}
                >
                  Quitar
                </button>
              </div>
            ))}
          </Lista>
          <button
            type="button"
            className={styles.secundario}
            onClick={() =>
              setFilas([...filas, { clave: Math.max(-1, ...filas.map((f) => f.clave)) + 1 }])
            }
          >
            Agregar horario
          </button>
        </div>
      </fieldset>

      {estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      <button disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
      <Link href="/panel" className={styles.enlace}>
        Cancelar
      </Link>
    </form>
  );
}
