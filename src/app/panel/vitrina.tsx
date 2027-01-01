"use client";

import Image from "next/image";
import Link from "next/link";
import { useOptimistic, useState } from "react";
import { Marcador } from "@/app/animaciones";
import type { Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import styles from "./panel.module.css";
import { cambiarAgotado } from "./productos/acciones";

type Ficha = Pick<Producto, "id" | "nombre" | "precio" | "opciones" | "foto" | "agotado">;
export type Seccion = { id: string; nombre: string; productos: Ficha[] };

type Props = {
  categorias: Seccion[];
  /** La categoría con la que se empieza, por ejemplo la del producto recién editado. */
  abierta?: string;
};

/** Los productos del local, una categoría por vez, con un interruptor para los agotados. */
export function Vitrina({ categorias, abierta }: Props) {
  const [elegida, setElegida] = useState(abierta);
  const actual = categorias.find(({ id }) => id === elegida) ?? categorias[0];

  return (
    <>
      <nav className={styles.categorias} aria-label="Categorías">
        {categorias.map(({ id, nombre }) => (
          <button
            key={id}
            type="button"
            aria-current={id === actual.id ? "true" : undefined}
            onClick={() => setElegida(id)}
          >
            {id === actual.id && <Marcador grupo="categorias-del-panel" />}
            {nombre}
          </button>
        ))}
      </nav>
      <p className={styles.indicacion}>
        {actual.productos.length === 0
          ? `Todavía no hay productos en ${actual.nombre}.`
          : "Tocá un producto para editarlo. Apagá el botón si se agotó."}
      </p>
      <ul key={actual.id} className={`${styles.vitrina} aparece`}>
        {actual.productos.map((producto) => (
          <FichaProducto key={producto.id} producto={producto} />
        ))}
      </ul>
    </>
  );
}

function FichaProducto({ producto }: { producto: Ficha }) {
  const { id, nombre, precio, opciones, foto } = producto;
  // El botón se mueve al tocarlo, sin esperar a la base. Si falla, vuelve a donde estaba.
  const [agotado, setAgotado] = useOptimistic(producto.agotado);
  return (
    <li className={agotado ? styles.sinStock : undefined}>
      <Link href={`/panel/productos/${id}`} aria-label={`Editar ${nombre}`}>
        <Image src={foto} alt="" width={64} height={64} />
        <span>
          <strong>{nombre}</strong>
          {agotado
            ? "Agotado"
            : opciones
              ? `Desde ${formatearPrecio(Math.min(...opciones.map((opcion) => opcion.precio)))}`
              : formatearPrecio(precio ?? 0)}
        </span>
      </Link>
      <form
        action={async () => {
          setAgotado(!agotado);
          await cambiarAgotado(id, !agotado);
        }}
      >
        <button
          className={styles.interruptor}
          role="switch"
          aria-checked={!agotado}
          aria-label={`${nombre}: disponible`}
        />
      </form>
    </li>
  );
}
