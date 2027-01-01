import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Marco } from "@/app/marco";
import { crearSupabase } from "@/supabase";
import { buscarColores } from "../../colores";
import styles from "../../panel.module.css";
import { editarProducto } from "../acciones";
import { BorrarProducto } from "../borrar";
import { FormularioProducto } from "../formulario";

export const metadata: Metadata = { title: "Editar producto | Menuzo" };

export default async function EditarProducto({ params }: PageProps<"/panel/productos/[id]">) {
  const { id } = await params;
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [producto, categorias, colores] = await Promise.all([
    supabase
      .from("productos")
      .select("nombre, descripcion, categoria_id, precio, opciones, foto")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categorias").select("id, nombre").order("orden"),
    buscarColores(supabase),
  ]);
  // 22P02: la dirección no tiene un id válido.
  if (producto.error && producto.error.code !== "22P02") throw producto.error;
  if (categorias.error) throw categorias.error;
  if (!producto.data) notFound();

  return (
    <Marco apartado="/panel" conSesion colores={colores}>
      <main className={`${styles.pagina} ${styles.angosta}`}>
        <h1>Editar producto</h1>
        <FormularioProducto
          accion={editarProducto.bind(null, id)}
          categorias={categorias.data}
          producto={producto.data}
        />
        <BorrarProducto id={id} nombre={producto.data.nombre} />
      </main>
    </Marco>
  );
}
