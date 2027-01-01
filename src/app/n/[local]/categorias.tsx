"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./menu.module.css";

/** Hasta dónde tiene que subir una categoría para ser la que se está viendo. */
const BORDE = 110;

/** Los enlaces a cada categoría, con la que se está viendo marcada. */
export function Categorias({ categorias }: { categorias: { id: string; nombre: string }[] }) {
  const [actual, setActual] = useState(categorias[0].id);
  const lista = useRef<HTMLUListElement>(null);
  const ids = categorias.map(({ id }) => id).join(" ");

  useEffect(() => {
    const revisar = () => {
      const secciones = ids.split(" ").flatMap((id) => document.getElementById(id) ?? []);
      const pasaron = secciones.filter((seccion) => seccion.getBoundingClientRect().top <= BORDE);
      const vista = pasaron.at(-1) ?? secciones[0];
      if (vista) setActual(vista.id);
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, [ids]);

  // En el celular la lista va de costado: la acompaña para que la marcada quede a la vista.
  useEffect(() => {
    const ul = lista.current;
    const enlace = ul?.querySelector<HTMLElement>("[aria-current]");
    if (!ul || !enlace) return;
    const corrida = enlace.getBoundingClientRect().left - ul.getBoundingClientRect().left;
    ul.scrollTo({ left: ul.scrollLeft + corrida - 20 });
  }, [actual]);

  return (
    <nav className={styles.categorias} aria-label="Categorías">
      <ul ref={lista}>
        {categorias.map(({ id, nombre }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === actual ? "true" : undefined}>
              {nombre}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
