import type { crearSupabase } from "@/supabase";

const FOTO_MAXIMA = 2 * 1024 * 1024;

type Supabase = Awaited<ReturnType<typeof crearSupabase>>;

/** La foto que llegó en el formulario, ya achicada por CampoFoto. */
export function leerFoto(datos: FormData) {
  const foto = datos.get("foto");
  const sirve =
    foto instanceof File &&
    foto.type === "image/jpeg" &&
    foto.size > 0 &&
    foto.size <= FOTO_MAXIMA;
  return sirve ? foto : null;
}

/** Guarda la foto en la carpeta del local y devuelve su enlace. */
export async function subirFoto(supabase: Supabase, local_id: string, archivo: File) {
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

export async function borrarFoto(supabase: Supabase, foto: string) {
  // Las fotos de los locales de ejemplo están en `public`, no en Supabase.
  const ruta = foto.split("/storage/v1/object/public/fotos/")[1];
  if (!ruta) return;
  const { error } = await supabase.storage.from("fotos").remove([ruta]);
  if (error) console.error("Quedó una foto sin borrar:", ruta, error);
}
