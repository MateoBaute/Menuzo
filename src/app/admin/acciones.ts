"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { calcularVencimiento } from "@/enlaces";
import { crearSupabase } from "@/supabase";
import { refrescar } from "../panel/refrescar";

export type Acceso = { email: string; tipo: "invite" | "recovery"; token: string };
export type EstadoAcceso = { error: string } | { acceso: Acceso; vence: number } | null;
export type Estado = { error?: string; listo?: string } | null;

/** La función de Supabase revisa que quien pide sea dueño de Menuzo. */
async function pedir<T>(cuerpo: Record<string, unknown>): Promise<{ datos: T } | { error: string }> {
  const supabase = await crearSupabase();
  const { data, error } = await supabase.functions.invoke<T>("accesos", { body: cuerpo });
  if (!error && data) {
    refrescar();
    return { datos: data };
  }
  if (error instanceof FunctionsHttpError && [400, 404, 409].includes(error.context.status)) {
    return { error: (await error.context.json()).error };
  }
  console.error(`Falló "${cuerpo.accion}":`, error);
  return { error: "Algo falló. Probá de nuevo." };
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
