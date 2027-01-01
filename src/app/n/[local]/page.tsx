import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Insignia } from "@/app/marco";
import { BotonTema } from "@/app/tema";
import { textoSobre } from "@/colores";
import { buscarCategorias, buscarLocal } from "@/menu";
import { numeroWhatsApp } from "@/whatsapp";
import { AlDia } from "./al-dia";
import styles from "./menu.module.css";
import { Pedido } from "./pedido";
import { Vidriera } from "./vidriera";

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

  // Sin un número de WhatsApp no hay a dónde mandar pedidos: el menú solo se mira.
  const numero = numeroWhatsApp(local.telefono);

  const encabezado = (
    <header className={styles.encabezado}>
      <Insignia local={local} lado={44} />
      <div>
        <h1>{local.nombre}</h1>
        {tieneDatos && <a href="#info">Dirección y horarios</a>}
      </div>
      <BotonTema />
    </header>
  );

  const contenido = (
    <>
      {local.ejemplo && <p className={styles.aviso}>Local de ejemplo, con datos inventados</p>}
      {categorias.length > 0 && !numero && (
        <p className={styles.aviso}>
          Este local todavía no recibe pedidos por WhatsApp. Podés mirar el menú.
        </p>
      )}
      {categorias.length > 0 ? (
        <Vidriera categorias={categorias} encabezado={encabezado} />
      ) : (
        <>
          {encabezado}
          <main className={styles.vacio}>
            <p>Este local todavía está armando su menú.</p>
          </main>
        </>
      )}
      {tieneDatos && (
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
      )}
    </>
  );

  return (
    <div className={styles.pagina} style={colores}>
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
