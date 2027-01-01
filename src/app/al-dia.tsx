"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = {
  /** Cada cuántos segundos buscar cambios mientras la página está a la vista. */
  cada?: number;
};

/** Trae los últimos cambios si la página ya estaba abierta y se vuelve a ella. */
export function AlDia({ cada }: Props) {
  const router = useRouter();

  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    // Con el botón "atrás", el navegador puede mostrar la página tal como había quedado.
    const alRestaurar = (evento: PageTransitionEvent) => {
      if (evento.persisted) router.refresh();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("pageshow", alRestaurar);
    const reloj = cada ? setInterval(alVolver, cada * 1000) : undefined;
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("pageshow", alRestaurar);
    };
  }, [router, cada]);

  return null;
}
