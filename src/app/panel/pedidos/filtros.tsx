"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { Despliegue, Marcador } from "@/app/animaciones";
import { fechaLarga } from "@/fechas";
import styles from "../panel.module.css";
import { Calendario } from "./calendario";
import calendario from "./calendario.module.css";

const OPCIONES = [
  { ver: "hoy", nombre: "Hoy" },
  { ver: "semana", nombre: "Esta semana" },
  { ver: "fecha", nombre: "Por fecha" },
] as const;

/** La fecha solo se usa al ver "Por fecha". */
export type Filtro = { ver: (typeof OPCIONES)[number]["ver"]; fecha: string };

/** Elige qué pedidos se ven. Queda en la dirección de la página, así no se pierde al recargar. */
export function Filtros({ filtro, hoy }: { filtro: Filtro; hoy: string }) {
  const router = useRouter();
  // El botón responde al tocarlo, sin esperar a que lleguen los pedidos.
  const [{ ver, fecha }, setElegido] = useOptimistic(filtro);
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  function elegir(nuevo: Filtro) {
    startTransition(() => {
      setElegido(nuevo);
      const parametros = new URLSearchParams(nuevo.ver === "fecha" ? nuevo : { ver: nuevo.ver });
      router.replace(`/panel/pedidos?${parametros}`, { scroll: false });
    });
  }

  return (
    <>
      <div className={styles.categorias} role="group" aria-label="Qué pedidos ver">
        {OPCIONES.map((opcion) => (
          <button
            key={opcion.ver}
            type="button"
            aria-current={opcion.ver === ver ? "true" : undefined}
            onClick={() => {
              if (opcion.ver === "fecha") setAbierto(true);
              // Volver a tocar "Por fecha" no cambia el día que ya se eligió.
              if (opcion.ver !== ver) elegir({ ver: opcion.ver, fecha: hoy });
            }}
          >
            {opcion.ver === ver && <Marcador grupo="filtros-de-pedidos" />}
            {opcion.nombre}
          </button>
        ))}
      </div>
      <Despliegue abierto={ver === "fecha"} className={calendario.porFecha}>
        <button
          ref={boton}
          type="button"
          className={calendario.elegido}
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          {fechaLarga(fecha)}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5h16M8 3v4M16 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
          </svg>
        </button>
        <Despliegue abierto={abierto}>
          <Calendario
            fecha={fecha}
            hasta={hoy}
            alElegir={(dia) => {
              elegir({ ver: "fecha", fecha: dia });
              setAbierto(false);
              // El día tocado desaparece: sin esto, quien usa el teclado pierde el lugar.
              boton.current?.focus({ preventScroll: true });
            }}
          />
        </Despliegue>
      </Despliegue>
    </>
  );
}
