"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Categoria, Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import { Cantidad, useCantidad, VerPedido } from "./pedido";
import styles from "./vidriera.module.css";

type Props = {
  categorias: Categoria[];
  /** El nombre del local y el botón del tema. */
  encabezado: ReactNode;
};

/**
 * Los productos de a uno, con la foto bien grande. Van todos en una sola fila que se desliza de
 * costado: las categorías saltan a su primer producto y la que se está viendo queda marcada.
 */
export function Vidriera({ categorias, encabezado }: Props) {
  const fila = useRef<HTMLUListElement>(null);
  const [visto, setVisto] = useState(0);

  const productos = categorias.flatMap((categoria) =>
    categoria.productos.map((producto, i) => ({ producto, categoria, lugar: i + 1 })),
  );
  // Si se borró un producto con el menú abierto, puede haber menos que antes.
  const actual = productos[Math.min(visto, productos.length - 1)];

  function revisar() {
    const ul = fila.current;
    if (!ul) return;
    const borde = ul.getBoundingClientRect().left;
    const lejos = [...ul.children].map((li) =>
      Math.abs(li.getBoundingClientRect().left - margen(ul) - borde),
    );
    setVisto(lejos.indexOf(Math.min(...lejos)));
  }

  function irA(producto: Producto) {
    const ul = fila.current;
    const li = ul?.children[productos.findIndex((otro) => otro.producto.id === producto.id)];
    if (!ul || !li) return;
    const corrida = li.getBoundingClientRect().left - margen(ul) - ul.getBoundingClientRect().left;
    // De un salto: deslizar por todos los del medio marea y carga sus fotos.
    ul.scrollTo({ left: ul.scrollLeft + corrida, behavior: "instant" });
  }

  return (
    <div className={styles.vidriera}>
      <div className={styles.arriba}>
        {encabezado}
        <FilaQueAcompana className={styles.categorias} etiqueta="Categorías" actual={actual.categoria.id}>
          {categorias.map(({ id, nombre, productos: [primero] }) => (
            <li key={id}>
              <button
                type="button"
                aria-current={id === actual.categoria.id ? "true" : undefined}
                onClick={() => irA(primero)}
              >
                {nombre}
              </button>
            </li>
          ))}
        </FilaQueAcompana>
      </div>

      <main>
        <ul ref={fila} className={styles.productos} onScroll={revisar}>
          {productos.map(({ producto, categoria, lugar }, i) => (
            <li key={producto.id} className={producto.agotado ? styles.agotado : undefined}>
              <div className={styles.foto}>
                <Image
                  src={producto.foto}
                  alt=""
                  width={1000}
                  height={1000}
                  sizes="(min-width: 900px) 50vw, 86vw"
                  preload={i === 0}
                />
                <p className={styles.lugar}>
                  {lugar} de {categoria.productos.length}
                </p>
                {producto.agotado && <p className={styles.aviso}>Agotado por hoy</p>}
              </div>
              <div className={styles.detalle}>
                <h2>{producto.nombre}</h2>
                {producto.descripcion && <p className={styles.descripcion}>{producto.descripcion}</p>}
                <Compra producto={producto} />
              </div>
            </li>
          ))}
        </ul>
      </main>

      {/* En la computadora, los demás platos de la categoría quedan a la vista. */}
      <FilaQueAcompana
        className={styles.tira}
        etiqueta={`Productos de ${actual.categoria.nombre}`}
        actual={actual.producto.id}
      >
        {actual.categoria.productos.map((producto) => (
          <li key={producto.id}>
            <button
              type="button"
              aria-current={producto.id === actual.producto.id ? "true" : undefined}
              onClick={() => irA(producto)}
            >
              <Image src={producto.foto} alt="" width={88} height={88} />
              <span>{producto.nombre}</span>
            </button>
          </li>
        ))}
      </FilaQueAcompana>
      <div className={styles.verPedido}>
        <VerPedido />
      </div>
    </div>
  );
}

const margen = (ul: HTMLElement) => Number.parseFloat(getComputedStyle(ul).scrollPaddingLeft) || 0;

/** El precio o las opciones, y el botón para sumarlo al pedido. */
function Compra({ producto }: { producto: Producto }) {
  const { id, nombre, precio, opciones, agotado } = producto;
  const [elegida, setElegida] = useState(0);
  const cantidad = useCantidad();
  const sePide = cantidad !== null && !agotado;

  if (!opciones) {
    return (
      <>
        <p className={styles.precio}>{formatearPrecio(precio ?? 0)}</p>
        {sePide && <Cantidad producto={id} opcion={null} nombre={nombre} />}
      </>
    );
  }

  // Si el local sacó una opción con el menú abierto, la elegida puede no existir más.
  const indice = Math.min(elegida, opciones.length - 1);
  return (
    <>
      <div
        className={styles.opciones}
        role={sePide ? "radiogroup" : undefined}
        aria-label={sePide ? `Opciones de ${nombre}` : undefined}
      >
        {opciones.map((opcion, i) => {
          const pedidas = sePide
            ? cantidad({ producto: id, opcion: opcion.nombre, nombre })
            : 0;
          const textos = (
            <>
              <span>{opcion.nombre}</span>
              <strong>{formatearPrecio(opcion.precio)}</strong>
            </>
          );
          if (!sePide) return <p key={i}>{textos}</p>;
          return (
            <label key={i}>
              <input
                type="radio"
                name={`opcion-${id}`}
                checked={i === indice}
                onChange={() => setElegida(i)}
              />
              {textos}
              {pedidas > 0 && (
                <span className={styles.pedidas} aria-label={`${pedidas} en el pedido`}>
                  {pedidas}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {sePide && <Cantidad producto={id} opcion={opciones[indice].nombre} nombre={nombre} />}
    </>
  );
}

type PropsFila = { className: string; etiqueta: string; actual: string; children: ReactNode };

/** Una fila de botones que se corre sola para que el marcado quede a la vista. */
function FilaQueAcompana({ className, etiqueta, actual, children }: PropsFila) {
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = lista.current;
    const marcado = ul?.querySelector("[aria-current]");
    if (!ul || !marcado) return;
    const corrida = marcado.getBoundingClientRect().left - ul.getBoundingClientRect().left;
    ul.scrollTo({ left: ul.scrollLeft + corrida - margen(ul) });
  }, [actual]);

  return (
    <nav className={className} aria-label={etiqueta}>
      <ul ref={lista}>{children}</ul>
    </nav>
  );
}
