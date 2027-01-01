import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import { crearSupabase } from "@/supabase";
import { numeroWhatsApp } from "@/whatsapp";
import styles from "./panel.module.css";
import { type Seccion, Vitrina } from "./vitrina";

export const metadata: Metadata = { title: "Panel | Menuzo" };

export default async function Panel({ searchParams }: PageProps<"/panel">) {
  // Después de editar un producto se vuelve a su categoría.
  const { abierta } = await searchParams;
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  // Los permisos de la base hacen que cada administrador reciba solo lo de su local.
  const [local, categorias, administrador, dueno] = await Promise.all([
    supabase.from("locales").select("nombre, ruta, telefono, color_principal, color_acento").maybeSingle(),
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
    <Marco apartado={local.data ? "/panel" : undefined} conSesion colores={local.data}>
      <main className={styles.pagina}>
        {local.data ? (
          <>
            <h1>Hola, {local.data.nombre}</h1>
            <div className={styles.accesos}>
              {categorias.data.length > 0 && (
                <Link href="/panel/productos/nuevo" className={styles.nuevo}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Agregar producto
                </Link>
              )}
              <Link href={`/n/${local.data.ruta}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
                Ver mi menú
              </Link>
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
            {categorias.data.length > 0 && (
              <Vitrina
                categorias={categorias.data}
                abierta={typeof abierta === "string" ? abierta : undefined}
              />
            )}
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
