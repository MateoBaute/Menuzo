"use server";

import { calcularVencimiento } from "@/enlaces";
import { llamarFuncion } from "@/funciones";
import { crearSupabase } from "@/supabase";
import { NUMERO_INVALIDO, numeroWhatsApp } from "@/whatsapp";
import { refrescar } from "../panel/refrescar";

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

const FALLO = { error: "Algo falló. Probá de nuevo." };

// Lo que sigue va directo a la base, que solo se lo permite al dueño con el código de su
// celular. El código del pedido evita aprobar un teléfono que cambió mientras se miraba.
export async function aprobarTelefono(
  local_id: string,
  codigo: string,
  _anterior: Estado,
): Promise<Estado> {
  const supabase = await crearSupabase();
  const { data, error } = await supabase
    .from("verificaciones_telefono")
    .update({ verificado_en: new Date().toISOString() })
    .eq("local_id", local_id)
    .eq("codigo", codigo)
    .select("local_id");
  if (error) {
    console.error("No se pudo aprobar el teléfono:", error);
    return FALLO;
  }
  if (data.length === 0) return { error: "El local cambió su número. Recargá la página." };
  refrescar();
  return null;
}

/** Sirve para rechazar un pedido y para quitar uno ya aprobado: el local puede pedir otro. */
export async function quitarVerificacion(
  local_id: string,
  codigo: string,
  _anterior: Estado,
): Promise<Estado> {
  const supabase = await crearSupabase();
  const { error } = await supabase
    .from("verificaciones_telefono")
    .delete()
    .eq("local_id", local_id)
    .eq("codigo", codigo);
  if (error) {
    console.error("No se pudo quitar la verificación:", error);
    return FALLO;
  }
  refrescar();
  return null;
}

export async function guardarWhatsApp(_anterior: Estado, datos: FormData): Promise<Estado> {
  const whatsapp = numeroWhatsApp(String(datos.get("whatsapp") ?? ""));
  if (!whatsapp) return { error: NUMERO_INVALIDO };

  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  const { data, error } = await supabase
    .from("duenos")
    .update({ whatsapp: `+${whatsapp}` })
    .eq("usuario_id", sesion?.claims.sub ?? "")
    .select("usuario_id");
  if (error || data.length === 0) {
    console.error("No se pudo guardar el WhatsApp del dueño:", error);
    return FALLO;
  }
  refrescar();
  return { listo: "Guardado." };
}
