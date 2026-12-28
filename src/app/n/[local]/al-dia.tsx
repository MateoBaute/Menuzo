"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Trae los últimos cambios si el menú ya estaba abierto y se vuelve a él. */
export function AlDia() {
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
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("pageshow", alRestaurar);
    };
  }, [router]);

  return null;
}
