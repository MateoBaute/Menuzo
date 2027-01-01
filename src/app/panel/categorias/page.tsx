import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Desplegable } from "@/app/animaciones";
import { Marco } from "@/app/marco";
import { crearSupabase } from "@/supabase";
import { buscarColores } from "../colores";
import styles from "../panel.module.css";
import { AgregarCategoria, BorrarCategoria, EditarCategoria } from "./formularios";

export const metadata: Metadata = { title: "Categorías | Menuzo" };

type Categoria = {
  id: string;
  nombre: string;
  descripcion: string | null;
  productos: { count: number }[];
};

export default async function Categorias() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: categorias, error }, colores] = await Promise.all([
    supabase
      .from("categorias")
      .select("id, nombre, descripcion, productos(count)")
      .order("orden")
      .overrideTypes<Categoria[], { merge: false }>(),
    buscarColores(supabase),
  ]);
  if (error) throw error;

  return (
    <Marco apartado="/panel/categorias" conSesion colores={colores}>
      <main className={styles.pagina}>
        <h1>Categorías</h1>
        <p>Agrupan los productos de tu menú, por ejemplo Pizzas o Bebidas.</p>

        <div className={`${styles.columnas} ${styles.tarjetaPrimero}`}>
          <section className={`${styles.categoria} ${styles.tarjeta}`}>
            <h2>Agregar una nueva</h2>
            <AgregarCategoria />
          </section>

          {categorias.length > 0 && (
            <section className={styles.categoria}>
              <h2>Tus categorías</h2>
              <ul>
                {categorias.map((categoria) => {
                  const cantidad = categoria.productos[0]?.count ?? 0;
                  return (
                    <li key={categoria.id} className={styles.desplegable}>
                      <Desplegable>
                        <summary>
                          <strong>{categoria.nombre}</strong>
                          <span>{cantidad === 1 ? "1 producto" : `${cantidad} productos`}</span>
                        </summary>
                        <EditarCategoria categoria={categoria} />
                        {cantidad === 0 ? (
                          <BorrarCategoria categoria={categoria} />
                        ) : (
                          <p>Para borrarla, primero mové o borrá sus productos.</p>
                        )}
                      </Desplegable>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </main>
    </Marco>
  );
}
