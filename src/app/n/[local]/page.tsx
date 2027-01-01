import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Insignia } from "@/app/marco";
import { BotonTema } from "@/app/tema";
import { textoSobre } from "@/colores";
import { buscarCategorias, buscarLocal, type Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import { numeroWhatsApp } from "@/whatsapp";
import { AlDia } from "./al-dia";
import { Categorias } from "./categorias";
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
  // En claro, los botones van con el color principal; en oscuro, con el de acento, que resalta más.
  const colores = {
    "--principal": local.color_principal,
    "--sobre-principal": textoSobre(local.color_principal),
    "--acento": local.color_acento,
    "--sobre-acento": textoSobre(local.color_acento),
  } as CSSProperties;

  const numero = numeroWhatsApp(local.telefono);
  // Sin un número de WhatsApp no hay a dónde mandar pedidos: el menú solo se mira.
  const recibePedidos = numero !== null || local.ejemplo;

  const contenido = (
    <>
      {local.ejemplo && <p className={styles.aviso}>Local de ejemplo, con datos inventados</p>}
      <header className={styles.encabezado}>
        <Insignia local={local} lado={72} />
        <div>
          <h1>{local.nombre}</h1>
          {local.descripcion && <p>{local.descripcion}</p>}
          {tieneDatos && (
            <a href="#info" className={styles.verDatos}>
              Dirección y horarios
            </a>
          )}
        </div>
        <BotonTema />
      </header>
      <div className={styles.cuerpo}>
        {categorias.length > 0 && (
          <Categorias categorias={categorias.map(({ id, nombre }) => ({ id, nombre }))} />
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
      </div>
      {tieneDatos && (
        <footer id="info" className={styles.pie}>
          <div>
            <div>
              <h2>Dónde y cuándo</h2>
              {local.direccion && <p>{local.direccion}</p>}
              {local.telefono && <p>Teléfono: {local.telefono}</p>}
            </div>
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
    <div className={styles.pagina} style={colores}>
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
      <Image src={foto} alt="" width={480} height={480} sizes="(min-width: 800px) 400px, 104px" />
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
