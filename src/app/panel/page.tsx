import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Opcion } from "@/locales/tipos";
import { formatearPrecio } from "@/precio";
import { crearSupabase } from "@/supabase";
import { salir } from "./acciones";
import styles from "./panel.module.css";
import { cambiarAgotado } from "./productos/acciones";

export const metadata: Metadata = { title: "Panel | Menuzo" };

type Producto = {
  id: string;
  nombre: string;
  precio: number | null;
  opciones: Opcion[] | null;
  foto: string;
  agotado: boolean;
};
type Categoria = { id: string; nombre: string; productos: Producto[] };

export default async function Panel() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  // Los permisos de la base hacen que cada administrador reciba solo lo de su local.
  const [local, categorias] = await Promise.all([
    supabase.from("locales").select("nombre, activo").maybeSingle(),
    supabase
      .from("categorias")
      .select("id, nombre, productos(id, nombre, precio, opciones, foto, agotado)")
      .order("orden")
      .order("orden", { referencedTable: "productos" })
      .overrideTypes<Categoria[], { merge: false }>(),
  ]);
  if (local.error) throw local.error;
  if (categorias.error) throw categorias.error;

  return (
    <main className={styles.pagina}>
      {local.data ? (
        <>
          <h1>{local.data.nombre}</h1>
          <p>
            {local.data.activo
              ? "Estos son los productos de tu local."
              : "Tu menú está en pausa y tus clientes no lo ven. Comunicate con Menuzo para activarlo."}
          </p>
          {categorias.data.length > 0 ? (
            <>
              <Link href="/panel/productos/nuevo" className={styles.agregar}>
                Agregar producto
              </Link>
              <Link href="/panel/categorias" className={styles.alternativa}>
                Categorías
              </Link>
            </>
          ) : (
            <>
              <p>Para cargar productos, primero creá una categoría.</p>
              <Link href="/panel/categorias" className={styles.agregar}>
                Crear una categoría
              </Link>
            </>
          )}
          {categorias.data.map((categoria) => (
            <section key={categoria.id} className={styles.categoria}>
              <h2>{categoria.nombre}</h2>
              {categoria.productos.length === 0 && <p>Sin productos por ahora.</p>}
              <ul>
                {categoria.productos.map((producto) => (
                  <FilaProducto key={producto.id} producto={producto} />
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : (
        <>
          <h1>Todavía no tenés un local</h1>
          <p>Tu usuario no está unido a ningún local. Comunicate con Menuzo para que lo sumen.</p>
        </>
      )}
      <form action={salir} className={styles.salir}>
        <button className={styles.secundario}>Salir</button>
      </form>
    </main>
  );
}

function FilaProducto({ producto }: { producto: Producto }) {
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
