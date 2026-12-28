"use server";

import { revalidatePath } from "next/cache";
import { crearSupabase } from "@/supabase";

export type EstadoCategoria = { error?: string; guardada?: string } | null;

function leerCategoria(datos: FormData) {
  return {
    nombre: String(datos.get("nombre") ?? "").trim(),
    descripcion: String(datos.get("descripcion") ?? "").trim() || null,
  };
}

const igualar = (nombre: string) => nombre.trim().toLocaleLowerCase("es");

// En todas las acciones, los permisos de la base impiden tocar categorías de otro local.

export async function agregarCategoria(
  _anterior: EstadoCategoria,
  datos: FormData,
): Promise<EstadoCategoria> {
  const categoria = leerCategoria(datos);
  if (!categoria.nombre) return { error: "Escribí el nombre de la categoría." };

  const supabase = await crearSupabase();
  const [administrador, existentes] = await Promise.all([
    supabase.from("administradores").select("local_id").maybeSingle(),
    supabase.from("categorias").select("nombre, orden"),
  ]);
  if (administrador.error || existentes.error) {
    console.error("No se pudo leer el local:", administrador.error ?? existentes.error);
    return { error: "No pudimos agregar la categoría. Probá de nuevo." };
  }
  if (!administrador.data) return { error: "Tu usuario no está unido a ningún local." };
  if (existentes.data.some(({ nombre }) => igualar(nombre) === igualar(categoria.nombre))) {
    return { error: "Ya tenés una categoría con ese nombre." };
  }

  const { error } = await supabase.from("categorias").insert({
    ...categoria,
    local_id: administrador.data.local_id,
    orden: Math.max(-1, ...existentes.data.map(({ orden }) => orden)) + 1,
  });
  if (error) {
    console.error("No se pudo agregar la categoría:", error);
    return { error: "No pudimos agregar la categoría. Probá de nuevo." };
  }
  revalidatePath("/panel", "layout");
  return { guardada: categoria.nombre };
}

export async function editarCategoria(
  id: string,
  _anterior: EstadoCategoria,
  datos: FormData,
): Promise<EstadoCategoria> {
  const categoria = leerCategoria(datos);
  if (!categoria.nombre) return { error: "Escribí el nombre de la categoría." };

  const supabase = await crearSupabase();
  const { data: otras } = await supabase.from("categorias").select("nombre").neq("id", id);
  if (otras?.some(({ nombre }) => igualar(nombre) === igualar(categoria.nombre))) {
    return { error: "Ya tenés una categoría con ese nombre." };
  }

  const { data, error } = await supabase
    .from("categorias")
    .update(categoria)
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("No se pudo guardar la categoría:", error);
    return { error: "No pudimos guardar los cambios. Probá de nuevo." };
  }
  if (data.length === 0) return { error: "Esta categoría ya no existe." };
  revalidatePath("/panel", "layout");
  return { guardada: categoria.nombre };
}

export async function borrarCategoria(
  id: string,
  _anterior: EstadoCategoria,
): Promise<EstadoCategoria> {
  const supabase = await crearSupabase();
  const { error } = await supabase.from("categorias").delete().eq("id", id);
  if (error) {
    // 23503: la base no deja borrar una categoría que todavía tiene productos.
    if (error.code === "23503") return { error: "Primero mové o borrá sus productos." };
    console.error("No se pudo borrar la categoría:", error);
    return { error: "No pudimos borrar la categoría. Probá de nuevo." };
  }
  revalidatePath("/panel", "layout");
  return null;
}
