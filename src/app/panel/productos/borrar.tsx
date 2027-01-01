"use client";

import { useState, useTransition } from "react";
import styles from "../panel.module.css";
import { borrarProducto } from "./acciones";

export function BorrarProducto({ id, nombre }: { id: string; nombre: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, startTransition] = useTransition();

  if (!confirmando) {
    return (
      <button type="button" className={styles.peligro} onClick={() => setConfirmando(true)}>
        Borrar producto
      </button>
    );
  }
  return (
    <div className={`${styles.confirmar} aparece`} role="group" aria-label="Confirmar borrado">
      <p>¿Borrar “{nombre}”? No se puede deshacer.</p>
      <button
        type="button"
        className={styles.peligro}
        disabled={borrando}
        onClick={() => startTransition(() => borrarProducto(id))}
      >
        {borrando ? "Borrando…" : "Sí, borrar"}
      </button>
      <button
        type="button"
        className={styles.secundario}
        disabled={borrando}
        autoFocus
        onClick={() => setConfirmando(false)}
      >
        No, dejarlo
      </button>
    </div>
  );
}
