"use server";

import { calcularVencimiento } from "@/enlaces";
import { llamarFuncion } from "@/funciones";
import { type EstadoColores, leerColores } from "../panel/colores";
import { refrescar } from "../panel/refrescar";
import { exigirDueno } from "./dueno";

export type Acceso = { email: string; tipo: "invite" | "recovery"; token: string };
export type EstadoAcceso = { error: string } | { acceso: Acceso; vence: number } | null;
export type Estado = { error?: string; listo?: string } | null;

/** La función de Supabase revisa que quien pide sea dueño de Menuzo. */
async function pedir<T>(cuerpo: Record<string, unknown>) {
  const respuesta = await llamarFuncion<T>("accesos", cuerpo);
  if ("datos" in respuesta) refrescar();
  return respuesta;
}

export async function crearLocal(_anterior: Estado, datos: FormData): Promise<Estado> {
  const nombre = datos.get("nombre");
  const respuesta = await pedir({ accion: "crear", nombre, ruta: datos.get("ruta") });
  if ("error" in respuesta) return respuesta;
  return { listo: `Diste de alta ${nombre}. Ya podés crearle el enlace de acceso.` };
}

export async function cambiarEstado(
  local_id: string,
  activo: boolean,
  _anterior: Estado,
): Promise<Estado> {
  const respuesta = await pedir({ accion: "estado", local_id, activo });
  return "error" in respuesta ? respuesta : null;
}

export async function eliminarLocal(local_id: string, _anterior: Estado): Promise<Estado> {
  const respuesta = await pedir({ accion: "eliminar", local_id });
  return "error" in respuesta ? respuesta : null;
}

export async function guardarPago(
  local_id: string,
  _anterior: Estado,
  datos: FormData,
): Promise<Estado> {
  const respuesta = await pedir({
    accion: "pago",
    local_id,
    pagado_hasta: datos.get("pagado_hasta"),
  });
  return "error" in respuesta ? respuesta : { listo: "Guardado." };
}

export async function crearEnlace(
  local_id: string,
  _anterior: EstadoAcceso,
  datos: FormData,
): Promise<EstadoAcceso> {
  const respuesta = await pedir<Acceso>({ accion: "enlace", local_id, email: datos.get("email") });
  return "error" in respuesta ? respuesta : { acceso: respuesta.datos, vence: calcularVencimiento() };
}

/** No pasa por la función: los permisos de la base dejan que el dueño cambie solo los suyos. */
export async function guardarMisColores(
  _anterior: EstadoColores,
  datos: FormData,
): Promise<EstadoColores> {
  const colores = leerColores(datos);
  if (!colores) return { error: "Elegí los dos colores." };

  const { supabase, dueno } = await exigirDueno();
  const { data, error } = await supabase
    .from("duenos")
    .update(colores)
    .eq("usuario_id", dueno.usuario_id)
    .select("usuario_id");
  // Si falta el código del celular, la base no da error: no cambia ninguna fila.
  if (error || data.length === 0) {
    console.error("No se pudieron guardar los colores del dueño:", error);
    return { error: "No pudimos guardar los colores. Probá de nuevo." };
  }
  refrescar();
  return { guardados: true };
}
