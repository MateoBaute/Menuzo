import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import type { Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import { crearSupabase } from "@/supabase";
import { numeroWhatsApp } from "@/whatsapp";
import styles from "./panel.module.css";
import { cambiarAgotado } from "./productos/acciones";

export const metadata: Metadata = { title: "Panel | Menuzo" };

type Fila = Pick<Producto, "id" | "nombre" | "precio" | "opciones" | "foto" | "agotado">;
type Seccion = { id: string; nombre: string; productos: Fila[] };

export default async function Panel({ searchParams }: PageProps<"/panel">) {
  // Después de editar un producto se vuelve con su categoría desplegada.
  const { abierta } = await searchParams;
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  // Los permisos de la base hacen que cada administrador reciba solo lo de su local.
  const [local, categorias, administrador, dueno] = await Promise.all([
    supabase.from("locales").select("nombre, ruta, telefono").maybeSingle(),
    supabase
      .from("categorias")
      .select("id, nombre, productos(id, nombre, precio, opciones, foto, agotado)")
      .order("orden")
      .order("orden", { referencedTable: "productos" })
      .overrideTypes<Seccion[], { merge: false }>(),
    supabase.from("administradores").select("local_id").maybeSingle(),
    supabase.from("duenos").select("usuario_id").maybeSingle(),
  ]);
  // Quien maneja Menuzo tiene su propio panel.
  if (dueno.data) redirect("/admin");
  if (local.error) throw local.error;
  if (categorias.error) throw categorias.error;
  if (administrador.error) throw administrador.error;

  return (
    <Marco apartado={local.data ? "/panel" : undefined} conSesion>
      <main className={styles.pagina}>
        {local.data ? (
          <>
            <div className={styles.cabecera}>
              <div>
                <h1>{local.data.nombre}</h1>
                <p>Estos son los productos de tu local.</p>
              </div>
              <div className={styles.botonera}>
                <Link href={`/n/${local.data.ruta}`} className={styles.alternativa}>
                  Ver mi menú
                </Link>
                {categorias.data.length > 0 && (
                  <Link href="/panel/productos/nuevo" className={styles.agregar}>
                    Agregar producto
                  </Link>
                )}
              </div>
            </div>
            {!numeroWhatsApp(local.data.telefono) && (
              <section className={styles.falta}>
                <h2>Falta tu número de WhatsApp</h2>
                <p>
                  Es obligatorio para recibir pedidos. Hasta que lo cargues, tus clientes ven el menú
                  pero no pueden pedir.
                </p>
                <Link href="/panel/datos#whatsapp" className={styles.agregar}>
                  Cargar mi WhatsApp
                </Link>
              </section>
            )}
            {categorias.data.length === 0 && (
              <div className={styles.vacio}>
                <p>Para cargar productos, primero creá una categoría.</p>
                <Link href="/panel/categorias" className={styles.agregar}>
                  Crear una categoría
                </Link>
              </div>
            )}
            <div className={styles.apartados}>
              {categorias.data.map(({ id, nombre, productos }) => (
                <details key={id} open={id === abierta}>
                  <summary>
                    <h2>{nombre}</h2>
                    <span>{contarProductos(productos.length)}</span>
                  </summary>
                  <ul>
                    {productos.map((producto) => (
                      <FilaProducto key={producto.id} producto={producto} />
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </>
        ) : administrador.data ? (
          // La base no devuelve el local cuando está dado de baja.
          <>
            <h1>Tu local está dado de baja</h1>
            <p>
              Tus clientes no ven el menú, pero tus datos siguen guardados. Comunicate con Menuzo para
              volver a activarlo.
            </p>
          </>
        ) : (
          <>
            <h1>Todavía no tenés un local</h1>
            <p>Tu usuario no está unido a ningún local. Comunicate con Menuzo para que lo sumen.</p>
          </>
        )}
      </main>
    </Marco>
  );
}

function contarProductos(cantidad: number) {
  if (cantidad === 0) return "Sin productos";
  return cantidad === 1 ? "1 producto" : `${cantidad} productos`;
}

function FilaProducto({ producto }: { producto: Fila }) {
  const { id, nombre, precio, opciones, foto, agotado } = producto;
  return (
    <li className={styles.producto}>
      <Image src={foto} alt="" width={64} height={64} />
      <div>
        <h3>{nombre}</h3>
        <p>
          {opciones
            ? `Desde ${formatearPrecio(Math.min(...opciones.map((opcion) => opcion.precio)))}`
            : formatearPrecio(precio ?? 0)}
          {agotado && <strong className={styles.agotado}>Agotado</strong>}
        </p>
        <div className={styles.acciones}>
          <Link
            href={`/panel/productos/${id}`}
            className={styles.secundario}
            aria-label={`Editar ${nombre}`}
          >
            Editar
          </Link>
          <form action={cambiarAgotado.bind(null, id, !agotado)}>
            <button
              className={styles.secundario}
              aria-label={agotado ? `Marcar ${nombre} disponible` : `Marcar ${nombre} agotado`}
            >
              {agotado ? "Marcar disponible" : "Marcar agotado"}
            </button>
          </form>
        </div>
      </div>
    </li>
  );
}
