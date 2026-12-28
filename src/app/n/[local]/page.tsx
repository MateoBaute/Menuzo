import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { locales } from "@/locales";
import type { Producto } from "@/locales/tipos";
import { formatearPrecio } from "@/precio";
import styles from "./menu.module.css";

export function generateStaticParams() {
  return [...locales.keys()].map((local) => ({ local }));
}

export async function generateMetadata({ params }: PageProps<"/n/[local]">): Promise<Metadata> {
  const local = locales.get((await params).local);
  if (!local) return {};
  return { title: `Menú de ${local.nombre}`, description: local.descripcion };
}

export default async function Menu({ params }: PageProps<"/n/[local]">) {
  const local = locales.get((await params).local);
  if (!local) notFound();

  const colores = {
    "--principal": local.colores.principal,
    "--acento": local.colores.acento,
  } as CSSProperties;

  return (
    <div style={colores}>
      {local.ejemplo && <p className={styles.aviso}>Local de ejemplo, con datos inventados</p>}
      <header className={styles.encabezado}>
        <h1>{local.nombre}</h1>
        <p>{local.descripcion}</p>
      </header>
      <nav className={styles.categorias} aria-label="Categorías">
        <ul>
          {local.categorias.map((categoria) => (
            <li key={categoria.id}>
              <a href={`#${categoria.id}`}>{categoria.nombre}</a>
            </li>
          ))}
        </ul>
      </nav>
      <main className={styles.contenido}>
        {local.categorias.map((categoria) => (
          <section key={categoria.id} id={categoria.id} className={styles.categoria}>
            <h2>{categoria.nombre}</h2>
            {categoria.descripcion && <p>{categoria.descripcion}</p>}
            <ul className={styles.productos}>
              {categoria.productos.map((producto) => (
                <FichaProducto key={producto.nombre} producto={producto} />
              ))}
            </ul>
          </section>
        ))}
      </main>
      <footer className={styles.pie}>
        <div>
          <h2>Dónde y cuándo</h2>
          <p>{local.direccion}</p>
          {local.telefono && <p>Teléfono: {local.telefono}</p>}
          <dl>
            {local.horarios.map(({ dias, horas }) => (
              <div key={dias}>
                <dt>{dias}</dt>
                <dd>{horas}</dd>
              </div>
            ))}
          </dl>
        </div>
      </footer>
    </div>
  );
}

function FichaProducto({ producto }: { producto: Producto }) {
  const { nombre, descripcion, precio, foto, agotado } = producto;
  return (
    <li className={agotado ? `${styles.producto} ${styles.agotado}` : styles.producto}>
      <div>
        <h3>{nombre}</h3>
        {agotado && <p className={styles.etiqueta}>Agotado por hoy</p>}
        {descripcion && <p className={styles.descripcion}>{descripcion}</p>}
        {typeof precio === "number" ? (
          <p className={styles.precio}>{formatearPrecio(precio)}</p>
        ) : (
          <dl className={styles.opciones}>
            {precio.map((opcion) => (
              <div key={opcion.nombre}>
                <dt>{opcion.nombre}</dt>
                <dd className={styles.precio}>{formatearPrecio(opcion.precio)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {foto && <Image src={foto} alt="" width={112} height={112} />}
    </li>
  );
}
