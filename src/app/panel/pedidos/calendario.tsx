"use client";

import { useState } from "react";
import { fechaLarga, lunesDe, MESES, sumarDias, sumarMes } from "@/fechas";
import styles from "./calendario.module.css";

type Props = {
  fecha: string;
  /** El último día que se puede elegir. */
  hasta: string;
  alElegir: (fecha: string) => void;
};

/** Un mes para elegir un día, con los colores del local. */
export function Calendario({ fecha, hasta, alElegir }: Props) {
  // El primer día del mes que se está mirando.
  const [mes, setMes] = useState(`${fecha.slice(0, 8)}01`);
  const siguiente = sumarMes(mes);
  const inicio = lunesDe(mes);
  // Siempre seis semanas, así lo de abajo no se mueve al cambiar de mes.
  const dias = Array.from({ length: 42 }, (_, i) => sumarDias(inicio, i));

  return (
    <div className={styles.calendario}>
      <div className={styles.mes}>
        <button
          type="button"
          aria-label="Mes anterior"
          onClick={() => setMes(`${sumarDias(mes, -1).slice(0, 8)}01`)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <strong aria-live="polite">
          {MESES[Number(mes.slice(5, 7)) - 1]} {mes.slice(0, 4)}
        </strong>
        <button
          type="button"
          aria-label="Mes siguiente"
          disabled={siguiente > hasta}
          onClick={() => setMes(siguiente)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      <div className={styles.semana} aria-hidden="true">
        {["L", "M", "M", "J", "V", "S", "D"].map((dia, i) => (
          <span key={i}>{dia}</span>
        ))}
      </div>
      <div key={mes} className={`${styles.dias} aparece`}>
        {dias.map((dia) => (
          <button
            key={dia}
            type="button"
            className={dia.slice(0, 7) === mes.slice(0, 7) ? undefined : styles.deOtroMes}
            aria-label={fechaLarga(dia)}
            aria-pressed={dia === fecha}
            aria-current={dia === hasta ? "date" : undefined}
            disabled={dia > hasta}
            onClick={() => alElegir(dia)}
          >
            {Number(dia.slice(8))}
          </button>
        ))}
      </div>
    </div>
  );
}
