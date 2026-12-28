"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Muestra los últimos cambios del menú al volver a él, sin tener que recargar a mano. */
export function AlDia() {
  const router = useRouter();

  useEffect(() => {
    // Con el botón "atrás", el navegador muestra la copia que guardó. Se recarga entera porque
    // router.refresh() puede recibir esa misma copia. Después de recargar deja de ser "atrás".
    const [visita] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (visita?.type === "back_forward") window.location.reload();

    const alRestaurar = (evento: PageTransitionEvent) => {
      if (evento.persisted) window.location.reload();
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    window.addEventListener("pageshow", alRestaurar);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.removeEventListener("pageshow", alRestaurar);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [router]);

  return null;
}
