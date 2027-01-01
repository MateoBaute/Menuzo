import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { buscarCategorias, buscarLocal, type Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import { numeroWhatsApp } from "@/whatsapp";
import { AlDia } from "./al-dia";
import styles from "./menu.module.css";
import { Cantidad, Pedido } from "./pedido";

// Se arma en cada visita. Si se guardara armado, Vercel daría una vez más la copia vieja
// después de cada cambio y el navegador se quedaría con ella.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/n/[local]">): Promise<Metadata> {
  const local = await buscarLocal((await params).local);
  if (!local) return {};
  return { title: `Menú de ${local.nombre}`, description: local.descripcion || undefined };
}

export default async function Menu({ params }: PageProps<"/n/[local]">) {
  const local = await buscarLocal((await params).local);
  if (!local) notFound();
  const categorias = await buscarCategorias(local.id);

  const tieneDatos = local.direccion || local.telefono || local.horarios.length > 0;
  const colores = {
    "--principal": local.color_principal,
    "--acento": local.color_acento,
  } as CSSProperties;

  const numero = numeroWhatsApp(local.telefono);
  // Sin un número de WhatsApp no hay a dónde mandar pedidos: el menú solo se mira.
  const recibePedidos = numero !== null || local.ejemplo;

  const contenido = (
    <>
      {local.ejemplo && <p className={styles.aviso}>Local de ejemplo, con datos inventados</p>}
      <header className={styles.encabezado}>
        {local.logo && <Image src={local.logo} alt="" width={88} height={88} />}
        <h1>{local.nombre}</h1>
        {local.descripcion && <p>{local.descripcion}</p>}
      </header>
      {categorias.length > 0 && (
        <nav className={styles.categorias} aria-label="Categorías">
          <ul>
            {categorias.map((categoria) => (
              <li key={categoria.id}>
                <a href={`#${categoria.id}`}>{categoria.nombre}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <main className={styles.contenido}>
        {categorias.length === 0 && (
          <p className={styles.vacio}>Este local todavía está armando su menú.</p>
        )}
        {categorias.length > 0 && !recibePedidos && (
          <p className={styles.sinPedidos}>
            Este local todavía no recibe pedidos por WhatsApp. Podés mirar el menú.
          </p>
        )}
        {categorias.map((categoria) => (
          <section key={categoria.id} id={categoria.id} className={styles.categoria}>
            <h2>{categoria.nombre}</h2>
            {categoria.descripcion && <p>{categoria.descripcion}</p>}
            <ul className={styles.productos}>
              {categoria.productos.map((producto) => (
                <FichaProducto key={producto.id} producto={producto} />
              ))}
            </ul>
          </section>
        ))}
      </main>
      {tieneDatos && (
        <footer className={styles.pie}>
          <div>
            <h2>Dónde y cuándo</h2>
            {local.direccion && <p>{local.direccion}</p>}
            {local.telefono && <p>Teléfono: {local.telefono}</p>}
            <dl>
              {local.horarios.map(({ dias, horas }, i) => (
                <div key={i}>
                  <dt>{dias}</dt>
                  <dd>{horas}</dd>
                </div>
              ))}
            </dl>
          </div>
        </footer>
      )}
    </>
  );

  return (
    <div style={colores}>
      <AlDia />
      {recibePedidos ? (
        <Pedido
          local={{ id: local.id, nombre: local.nombre }}
          numero={numero}
          productos={categorias.flatMap(({ productos }) =>
            productos.map(({ id, nombre, precio, opciones, agotado }) => ({
              id,
              nombre,
              precio,
              opciones,
              agotado,
            })),
          )}
        >
          {contenido}
        </Pedido>
      ) : (
        contenido
      )}
    </div>
  );
}

function FichaProducto({ producto }: { producto: Producto }) {
  const { id, nombre, descripcion, precio, opciones, foto, agotado } = producto;
  return (
    <li className={agotado ? `${styles.producto} ${styles.agotado}` : styles.producto}>
      <div>
        <h3>{nombre}</h3>
        {agotado && <p className={styles.etiqueta}>Agotado por hoy</p>}
        {descripcion && <p className={styles.descripcion}>{descripcion}</p>}
        {precio !== null && (
          <div className={styles.compra}>
            <p className={styles.precio}>{formatearPrecio(precio)}</p>
            {!agotado && <Cantidad producto={id} opcion={null} nombre={nombre} />}
          </div>
        )}
      </div>
      <Image src={foto} alt="" width={112} height={112} />
      {opciones && (
        <ul className={styles.opciones}>
          {opciones.map((opcion, i) => (
            <li key={i}>
              <span>{opcion.nombre}</span>
              <span className={styles.precio}>{formatearPrecio(opcion.precio)}</span>
              {!agotado && <Cantidad producto={id} opcion={opcion.nombre} nombre={nombre} />}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
