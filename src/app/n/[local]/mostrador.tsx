"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cerrar, Marcador, Ventana } from "@/app/animaciones";
import type { Categoria, Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import styles from "./mostrador.module.css";
import { Cantidad, ResumenPedido, useCantidad } from "./pedido";

/** Hasta dónde tiene que subir una categoría para ser la que se está viendo. */
const BORDE = 120;

type Props = {
  categorias: Categoria[];
  /** Lo que va debajo de los productos. */
  children: ReactNode;
};

/** Las categorías al costado, con foto, y todos los productos a la vista. */
export function Mostrador({ categorias, children }: Props) {
  const ficha = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const producto = categorias
    .flatMap(({ productos }) => productos)
    .find(({ id }) => id === abierto);

  function abrir(id: string) {
    setAbierto(id);
    ficha.current?.showModal();
  }

  return (
    <div className={styles.mostrador}>
      <Costado categorias={categorias} />
      <div className={styles.centro}>
        <main>
          {categorias.map(({ id, nombre, descripcion, productos }) => (
            <section key={id} id={id} className={styles.categoria}>
              <h2>{nombre}</h2>
              {descripcion && <p>{descripcion}</p>}
              <ul>
                {productos.map((producto) => (
                  <Cuadro key={producto.id} producto={producto} abrir={() => abrir(producto.id)} />
                ))}
              </ul>
            </section>
          ))}
        </main>
        {children}
      </div>
      <ResumenPedido />
      <Ventana ref={ficha} className={styles.ficha} aria-label={producto?.nombre}>
        {producto && (
          <Ficha key={producto.id} producto={producto} cerrar={() => cerrar(ficha.current)} />
        )}
      </Ventana>
    </div>
  );
}

/** Los enlaces a cada categoría, con la que se está viendo marcada. */
function Costado({ categorias }: { categorias: Categoria[] }) {
  const [actual, setActual] = useState(categorias[0].id);
  const lista = useRef<HTMLUListElement>(null);
  const ids = categorias.map(({ id }) => id).join(" ");

  useEffect(() => {
    const revisar = () => {
      const secciones = ids.split(" ").flatMap((id) => document.getElementById(id) ?? []);
      const pasaron = secciones.filter((seccion) => seccion.getBoundingClientRect().top <= BORDE);
      // Al llegar al final, la última puede ser muy corta para subir hasta el borde.
      const alFinal = window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
      const vista =
        alFinal && window.scrollY > 0 ? secciones.at(-1) : (pasaron.at(-1) ?? secciones[0]);
      if (vista) setActual(vista.id);
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, [ids]);

  // Con muchas categorías la lista se corre: la acompaña para que la marcada quede a la vista.
  useEffect(() => {
    const ul = lista.current;
    const enlace = ul?.querySelector("[aria-current]");
    if (!ul || !enlace) return;
    const corrida = enlace.getBoundingClientRect().top - ul.getBoundingClientRect().top;
    ul.scrollTo({ top: ul.scrollTop + corrida - ul.clientHeight / 3 });
  }, [actual]);

  return (
    <nav className={styles.costado} aria-label="Categorías">
      <ul ref={lista}>
        {categorias.map(({ id, nombre, productos }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === actual ? "true" : undefined}>
              {id === actual && <Marcador grupo="categorias-del-menu" />}
              <Image src={productos[0].foto} alt="" width={56} height={56} />
              <span>{nombre}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Cuadro({ producto, abrir }: { producto: Producto; abrir: () => void }) {
  const { id, nombre, precio, opciones, foto, agotado } = producto;
  const cantidad = useCantidad();
  const pedidas = opciones
    ? opciones.reduce(
        (suma, opcion) => suma + (cantidad?.({ producto: id, opcion: opcion.nombre, nombre }) ?? 0),
        0,
      )
    : 0;

  return (
    <li className={agotado ? `${styles.cuadro} ${styles.agotado}` : styles.cuadro}>
      <div className={styles.foto}>
        <Image src={foto} alt="" width={480} height={480} sizes="(min-width: 700px) 260px, 40vw" />
        {agotado && <p>Agotado</p>}
      </div>
      <h3>
        {/* Ocupa todo el cuadro, así se puede tocar en cualquier parte. */}
        <button type="button" onClick={abrir}>
          {nombre}
        </button>
      </h3>
      <p className={styles.precio}>{precioCorto(precio, opciones)}</p>
      {cantidad && !agotado && (
        <div className={styles.sumar}>
          {opciones ? (
            <button type="button" aria-label={`Elegir ${nombre}`} onClick={abrir}>
              <span key={pedidas} className={pedidas > 0 ? "salto" : undefined}>
                {pedidas > 0 ? pedidas : "+"}
              </span>
            </button>
          ) : (
            <Cantidad producto={id} opcion={null} nombre={nombre} corta />
          )}
        </div>
      )}
    </li>
  );
}

function precioCorto(precio: number | null, opciones: Producto["opciones"]) {
  if (!opciones) return formatearPrecio(precio ?? 0);
  const menor = formatearPrecio(Math.min(...opciones.map((opcion) => opcion.precio)));
  return opciones.length > 1 ? `Desde ${menor}` : menor;
}

/** Un producto con su descripción y todas sus opciones. */
function Ficha({ producto, cerrar }: { producto: Producto; cerrar: () => void }) {
  const { id, nombre, descripcion, precio, opciones, foto, agotado } = producto;
  return (
    <div className={agotado ? `${styles.contenido} ${styles.agotado}` : styles.contenido}>
      <div className={styles.foto}>
        <Image
          src={foto}
          alt=""
          width={1000}
          height={1000}
          sizes="(min-width: 560px) 520px, 100vw"
        />
        {agotado && <p>Agotado por hoy</p>}
      </div>
      <h2>{nombre}</h2>
      {descripcion && <p className={styles.descripcion}>{descripcion}</p>}
      <ul>
        {(opciones ?? [{ nombre: null, precio: precio ?? 0 }]).map((opcion, i) => (
          <li key={i}>
            <div>
              {opcion.nombre && <span>{opcion.nombre}</span>}
              <strong>{formatearPrecio(opcion.precio)}</strong>
            </div>
            {!agotado && <Cantidad producto={id} opcion={opcion.nombre} nombre={nombre} />}
          </li>
        ))}
      </ul>
      <button type="button" className={styles.listo} onClick={cerrar}>
        Seguir mirando
      </button>
    </div>
  );
}
