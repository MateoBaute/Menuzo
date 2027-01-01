"use client";

import { type RefObject, useRef, useState } from "react";
import { Despliegue } from "@/app/animaciones";
import { buscarDireccion } from "@/direccion";
import styles from "./pedido.module.css";

/** Con menos precisión, como en una computadora sin GPS, saldría la calle de otra cuadra. */
const PRECISION_MINIMA_METROS = 100;

const AVISOS = {
  buscando: "Buscando tu dirección…",
  encontrada: "Revisá la dirección para evitar errores. El número puede ser el de al lado.",
  permiso: "No tenemos permiso para ver tu ubicación. Escribí la dirección.",
  imprecisa: "Tu ubicación no llegó con suficiente precisión. Escribí la dirección.",
  lejos: "No encontramos una calle con número cerca tuyo. Escribí la dirección.",
  error: "No pudimos encontrar tu dirección. Escribila o probá de nuevo.",
};

type Props = {
  valor: string;
  alCambiar: (direccion: string) => void;
  /** Se intentó enviar el pedido sin dirección. */
  falta: boolean;
  campo: RefObject<HTMLInputElement | null>;
};

/** Dirección para el envío: se escribe, o se completa con la ubicación y se corrige. */
export function CampoDireccion({ valor, alCambiar, falta, campo }: Props) {
  const [aviso, setAviso] = useState<keyof typeof AVISOS | null>(null);
  // Si mientras se busca el cliente escribe, vale lo que escribió.
  const busqueda = useRef(0);

  function usarUbicacion() {
    const esta = ++busqueda.current;
    const terminar = (resultado: keyof typeof AVISOS, direccion?: string) => {
      if (esta !== busqueda.current) return;
      setAviso(resultado);
      if (direccion) alCambiar(direccion);
    };

    if (!navigator.geolocation) return terminar("error");
    setAviso("buscando");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (coords.accuracy > PRECISION_MINIMA_METROS) return terminar("imprecisa");
        try {
          const direccion = await buscarDireccion({
            latitud: coords.latitude,
            longitud: coords.longitude,
          });
          if (direccion) terminar("encontrada", direccion);
          else terminar("lejos");
        } catch {
          terminar("error");
        }
      },
      ({ code, PERMISSION_DENIED }) => terminar(code === PERMISSION_DENIED ? "permiso" : "error"),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  return (
    <div>
      <label>
        Dirección
        <input
          ref={campo}
          aria-invalid={falta}
          aria-describedby={falta ? "falta-direccion" : undefined}
          value={valor}
          onChange={(evento) => {
            busqueda.current++;
            setAviso(null);
            alCambiar(evento.target.value);
          }}
          placeholder="Calle y número"
          autoComplete="street-address"
          maxLength={150}
        />
      </label>
      <Despliegue abierto={falta}>
        <p id="falta-direccion" role="alert" className={styles.error}>
          Escribí la dirección para el delivery.
        </p>
      </Despliegue>
      <button
        type="button"
        className={styles.ubicacion}
        disabled={aviso === "buscando"}
        onClick={usarUbicacion}
      >
        Usar mi ubicación actual
      </button>
      <p role="status" className={styles.aviso}>
        {aviso && (
          <span key={aviso} className="aparece">
            {AVISOS[aviso]}
          </span>
        )}
      </p>
    </div>
  );
}
