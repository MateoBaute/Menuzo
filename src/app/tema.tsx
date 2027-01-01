"use client";

import { useLayoutEffect } from "react";
import { ponerTema } from "@/tema";
import { conCalma } from "./animaciones";
import styles from "./marco.module.css";

/** Cambia entre claro y oscuro, y lo recuerda en este navegador. */
export function BotonTema() {
  // En "no encontrado", Next arma la página en el navegador y el script de layout.tsx no corre.
  useLayoutEffect(() => {
    if (!document.documentElement.dataset.tema) ponerTema();
  }, []);

  return (
    <button
      type="button"
      className={styles.tema}
      aria-label="Cambiar entre tema claro y oscuro"
      title="Cambiar entre tema claro y oscuro"
      onClick={() => {
        const { dataset } = document.documentElement;
        const tema = dataset.tema === "oscuro" ? "claro" : "oscuro";
        const cambiar = () => {
          dataset.tema = tema;
        };
        // El navegador funde una foto de la página vieja con la nueva. Si no sabe, cambia al instante.
        if (!document.startViewTransition || conCalma()) cambiar();
        else document.startViewTransition(cambiar);
        try {
          localStorage.setItem("tema", tema);
        } catch {
          // Sin acceso al almacenamiento, dura lo que dure la página abierta.
        }
      }}
    >
      {/* Se dibujan los dos y el CSS muestra el que va: el servidor no sabe qué tema se usa. */}
      <svg className={styles.luna} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
      </svg>
      <svg className={styles.sol} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    </button>
  );
}
