"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearSupabase } from "@/supabase";

export type EstadoProducto = { error: string } | null;

const PRECIO_MAXIMO = 99_999_999.99;
const FOTO_MAXIMA = 2 * 1024 * 1024;

type Supabase = Awaited<ReturnType<typeof crearSupabase>>;

function leerPrecio(valor: FormDataEntryValue | undefined) {
  const texto = String(valor ?? "").trim();
  const precio = Number(texto);
  if (!texto || !Number.isFinite(precio) || precio < 0 || precio > PRECIO_MAXIMO) return null;
  return Math.round(precio * 100) / 100;
}

/** Revisa lo que llegó del formulario. Devuelve los datos listos para guardar o qué corregir. */
function leerProducto(datos: FormData) {
  const nombre = String(datos.get("nombre") ?? "").trim();
  const descripcion = String(datos.get("descripcion") ?? "").trim() || null;
  const categoria_id = String(datos.get("categoria") ?? "");
  if (!nombre) return { error: "Escribí el nombre del producto." };
  if (!categoria_id) return { error: "Elegí una categoría." };

  const base = { nombre, descripcion, categoria_id };

  if (datos.get("tipo") !== "varios") {
    const precio = leerPrecio(datos.get("precio") ?? undefined);
    if (precio === null) return { error: "Revisá el precio: tiene que ser un número." };
    return { producto: { ...base, precio, opciones: null } };
  }

  const nombres = datos.getAll("opcionNombre");
  const precios = datos.getAll("opcionPrecio");
  const opciones = [];
  for (const [i, valor] of nombres.entries()) {
    const opcion = String(valor).trim();
    const precio = leerPrecio(precios[i]);
    if (!opcion || precio === null) {
      return { error: "Completá el nombre y el precio de cada opción." };
    }
    opciones.push({ nombre: opcion, precio });
  }
  if (opciones.length === 0) return { error: "Agregá al menos una opción con su precio." };
  return { producto: { ...base, precio: null, opciones } };
}

// En todas las acciones, los permisos de la base impiden tocar productos de otro local.

export async function agregarProducto(
  _anterior: EstadoProducto,
  datos: FormData,
): Promise<EstadoProducto> {
  const { producto, error: aCorregir } = leerProducto(datos);
  if (!producto) return { error: aCorregir };
  const archivo = leerFoto(datos);
  if (!archivo) return { error: "Agregá una foto del producto." };

  const supabase = await crearSupabase();
  const [local_id, ultimo] = await Promise.all([
    buscarLocal(supabase),
    supabase
      .from("productos")
      .select("orden")
      .eq("categoria_id", producto.categoria_id)
      .order("orden", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (!local_id) return { error: "Tu usuario no está unido a ningún local." };

  const foto = await subirFoto(supabase, local_id, archivo);
  if (!foto) return { error: "No pudimos subir la foto. Probá de nuevo." };

  const { error } = await supabase
    .from("productos")
    .insert({ ...producto, local_id, foto, orden: (ultimo.data?.orden ?? -1) + 1 });
  if (error) {
    console.error("No se pudo agregar el producto:", error);
    await borrarFoto(supabase, foto);
    return { error: "No pudimos agregar el producto. Probá de nuevo." };
  }

  revalidatePath("/panel");
  redirect("/panel");
}

export async function editarProducto(
  id: string,
  _anterior: EstadoProducto,
  datos: FormData,
): Promise<EstadoProducto> {
  const { producto, error: aCorregir } = leerProducto(datos);
  if (!producto) return { error: aCorregir };
  const archivo = leerFoto(datos);

  const supabase = await crearSupabase();
  const { data: actual } = await supabase
    .from("productos")
    .select("local_id, foto")
    .eq("id", id)
    .maybeSingle();
  if (!actual) return { error: "Este producto ya no existe." };

  let foto: string = actual.foto;
  if (archivo) {
    const nueva = await subirFoto(supabase, actual.local_id, archivo);
    if (!nueva) return { error: "No pudimos subir la foto. Probá de nuevo." };
    foto = nueva;
  }

  const { error } = await supabase
    .from("productos")
    .update({ ...producto, foto })
    .eq("id", id);
  if (error) {
    console.error("No se pudo guardar el producto:", error);
    if (archivo) await borrarFoto(supabase, foto);
    return { error: "No pudimos guardar los cambios. Probá de nuevo." };
  }
  if (archivo) await borrarFoto(supabase, actual.foto);

  revalidatePath("/panel");
  redirect("/panel");
}

export async function cambiarAgotado(id: string, agotado: boolean) {
  const supabase = await crearSupabase();
  const { error } = await supabase.from("productos").update({ agotado }).eq("id", id);
  if (error) throw error;
  revalidatePath("/panel");
}

export async function borrarProducto(id: string) {
  const supabase = await crearSupabase();
  const { data, error } = await supabase.from("productos").delete().eq("id", id).select("foto");
  if (error) throw error;
  for (const { foto } of data) await borrarFoto(supabase, foto);
  revalidatePath("/panel");
  redirect("/panel");
}

async function buscarLocal(supabase: Supabase): Promise<string | undefined> {
  const { data } = await supabase.from("administradores").select("local_id").maybeSingle();
  return data?.local_id;
}

function leerFoto(datos: FormData) {
  const foto = datos.get("foto");
  const sirve =
    foto instanceof File &&
    foto.type === "image/jpeg" &&
    foto.size > 0 &&
    foto.size <= FOTO_MAXIMA;
  return sirve ? foto : null;
}

/** Guarda la foto en la carpeta del local y devuelve su enlace. */
async function subirFoto(supabase: Supabase, local_id: string, archivo: File) {
  const fotos = supabase.storage.from("fotos");
  const ruta = `${local_id}/${crypto.randomUUID()}.jpg`;
  const { error } = await fotos.upload(ruta, archivo, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
  });
  if (error) {
    console.error("No se pudo subir la foto:", error);
    return null;
  }
  return fotos.getPublicUrl(ruta).data.publicUrl;
}

async function borrarFoto(supabase: Supabase, foto: string) {
  // Las fotos de los locales de ejemplo están en `public`, no en Supabase.
  const ruta = foto.split("/storage/v1/object/public/fotos/")[1];
  if (!ruta) return;
  const { error } = await supabase.storage.from("fotos").remove([ruta]);
  if (error) console.error("Quedó una foto sin borrar:", ruta, error);
}
