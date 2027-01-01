"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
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

/** Los productos del local en fotos, una categoría por vez. */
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
            {nombre}
          </button>
        ))}
      </nav>
      {actual.productos.length === 0 && (
        <p className={styles.sinProductos}>Todavía no hay productos en {actual.nombre}.</p>
      )}
      <ul className={styles.vitrina}>
        {actual.productos.map((producto) => (
          <FichaProducto key={producto.id} producto={producto} />
        ))}
      </ul>
    </>
  );
}

function FichaProducto({ producto }: { producto: Ficha }) {
  const { id, nombre, precio, opciones, foto, agotado } = producto;
  return (
    <li className={agotado ? styles.sinStock : undefined}>
      <Link href={`/panel/productos/${id}`} aria-label={`Editar ${nombre}`}>
        <span className={styles.marcoFoto}>
          <Image
            src={foto}
            alt=""
            width={480}
            height={480}
            sizes="(min-width: 720px) 250px, 46vw"
          />
          {agotado && <strong>Agotado</strong>}
        </span>
        <h2>{nombre}</h2>
        <p>
          {opciones
            ? `Desde ${formatearPrecio(Math.min(...opciones.map((opcion) => opcion.precio)))}`
            : formatearPrecio(precio ?? 0)}
        </p>
      </Link>
      <form action={cambiarAgotado.bind(null, id, !agotado)}>
        <button
          className={styles.secundario}
          aria-label={agotado ? `Marcar ${nombre} disponible` : `Marcar ${nombre} agotado`}
        >
          {agotado ? "Marcar disponible" : "Marcar agotado"}
        </button>
      </form>
    </li>
  );
}
