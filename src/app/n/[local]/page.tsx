import type { Metadata } from "next";
import { notFound } from "next/navigation";
import colores from "@/app/colores.module.css";
import { Insignia } from "@/app/marco";
import { BotonTema } from "@/app/tema";
import { variablesDeColores } from "@/colores";
import { buscarCategorias, buscarLocal } from "@/menu";
import { numeroWhatsApp } from "@/whatsapp";
import { AlDia } from "./al-dia";
import styles from "./menu.module.css";
import { Mostrador } from "./mostrador";
import { Pedido } from "./pedido";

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
  // Sin un número de WhatsApp no hay a dónde mandar pedidos: el menú solo se mira.
  const numero = numeroWhatsApp(local.telefono);

  const encabezado = (
    <header className={styles.encabezado}>
      <Insignia local={local} lado={52} />
      <div>
        <h1>{local.nombre}</h1>
        {tieneDatos && <a href="#info">Dirección y horarios</a>}
      </div>
      <BotonTema />
    </header>
  );

  const pie = tieneDatos && (
    <footer id="info" className={styles.pie}>
      <div>
        <div>
          <h2>{local.nombre}</h2>
          {local.descripcion && <p>{local.descripcion}</p>}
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
  );

  const contenido = (
    <>
      {local.ejemplo && <p className={styles.aviso}>Local de ejemplo, con datos inventados</p>}
      {categorias.length > 0 && !numero && (
        <p className={styles.aviso}>
          Este local todavía no recibe pedidos por WhatsApp. Podés mirar el menú.
        </p>
      )}
      {encabezado}
      {categorias.length > 0 ? (
        <Mostrador categorias={categorias}>{pie}</Mostrador>
      ) : (
        <div className={styles.sinProductos}>
          <main>
            <p>Este local todavía está armando su menú.</p>
          </main>
          {pie}
        </div>
      )}
    </>
  );

  return (
    <div
      className={`${colores.menu} ${styles.pagina}`}
      style={variablesDeColores(local.color_principal, local.color_acento)}
    >
      <AlDia />
      {numero ? (
        <Pedido
          local={{ id: local.id, nombre: local.nombre }}
          numero={numero}
          productos={categorias.flatMap(({ productos }) =>
            productos.map(({ id, nombre, precio, opciones, foto, agotado }) => ({
              id,
              nombre,
              precio,
              opciones,
              foto,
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
