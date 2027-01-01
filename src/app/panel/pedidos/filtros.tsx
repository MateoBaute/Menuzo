"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";
import { Despliegue, Marcador } from "@/app/animaciones";
import styles from "../panel.module.css";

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
            onClick={() => elegir({ ver: opcion.ver, fecha: hoy })}
          >
            {opcion.ver === ver && <Marcador grupo="filtros-de-pedidos" />}
            {opcion.nombre}
          </button>
        ))}
      </div>
      <Despliegue abierto={ver === "fecha"} className={`${styles.formulario} ${styles.porFecha}`}>
        <label>
          Elegí el día
          <input
            type="date"
            value={fecha}
            max={hoy}
            // Vacía es cuando se la borra o está a medio escribir.
            onChange={({ target }) => target.value && elegir({ ver: "fecha", fecha: target.value })}
          />
        </label>
      </Despliegue>
    </>
  );
}
