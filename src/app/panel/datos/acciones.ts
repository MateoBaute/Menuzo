"use server";

import { redirect } from "next/navigation";
import { llamarFuncion } from "@/funciones";
import type { Horario } from "@/menu";
import { crearSupabase } from "@/supabase";
import { NUMERO_INVALIDO, numeroWhatsApp } from "@/whatsapp";
import { borrarFoto, leerFoto, subirFoto } from "../fotos";
import { refrescar } from "../refrescar";

export type EstadoDatos = { error: string } | null;

export async function guardarDatos(
  _anterior: EstadoDatos,
  datos: FormData,
): Promise<EstadoDatos> {
  const texto = (campo: string) => String(datos.get(campo) ?? "").trim();

  const nombre = texto("nombre");
  if (!nombre) return { error: "Escribí el nombre del local." };

  // Sin un número que sirva, el local no puede recibir pedidos.
  const telefono = texto("telefono");
  if (!telefono) return { error: "Escribí el celular con WhatsApp del local." };
  if (!numeroWhatsApp(telefono)) return { error: NUMERO_INVALIDO };

  const horas = datos.getAll("horas");
  const horarios: Horario[] = datos.getAll("dias").map((dias, i) => ({
    dias: String(dias).trim(),
    horas: String(horas[i] ?? "").trim(),
  }));
  if (horarios.some((horario) => !horario.dias || !horario.horas)) {
    return { error: "Completá los días y las horas de cada horario." };
  }

  const supabase = await crearSupabase();
  // Los permisos de la base hacen que cada administrador reciba solo su local.
  const { data: actual } = await supabase.from("locales").select("id, logo").maybeSingle();
  if (!actual) return { error: "No pudimos encontrar tu local. Probá de nuevo." };

  const archivo = leerFoto(datos);
  let logo: string | null = datos.has("quitarLogo") ? null : actual.logo;
  if (archivo) {
    logo = await subirFoto(supabase, actual.id, archivo);
    if (!logo) return { error: "No pudimos subir el logo. Probá de nuevo." };
  }

  const { error } = await supabase
    .from("locales")
    .update({
      nombre,
      descripcion: texto("descripcion"),
      direccion: texto("direccion"),
      telefono,
      horarios,
      logo,
    })
    .eq("id", actual.id);
  if (error) {
    console.error("No se pudieron guardar los datos del local:", error);
    if (archivo && logo) await borrarFoto(supabase, logo);
    return { error: "No pudimos guardar los cambios. Probá de nuevo." };
  }
  if (actual.logo && actual.logo !== logo) await borrarFoto(supabase, actual.logo);

  refrescar();
  redirect("/panel");
}

export type EstadoMail = { error: string } | null;

export async function enviarCodigo(_anterior: EstadoMail): Promise<EstadoMail> {
  const respuesta = await llamarFuncion("verificar-mail", { accion: "enviar" });
  if ("error" in respuesta) return respuesta;
  refrescar();
  return null;
}

export async function comprobarCodigo(
  _anterior: EstadoMail,
  datos: FormData,
): Promise<EstadoMail> {
  const codigo = String(datos.get("codigo") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(codigo)) return { error: "El código tiene 6 números." };

  const respuesta = await llamarFuncion("verificar-mail", { accion: "comprobar", codigo });
  if ("error" in respuesta) return respuesta;
  refrescar();
  return null;
}

export type EstadoTelefono = { error: string } | null;

/** La clave pública del captcha que hay que resolver antes de pedir el SMS. */
export async function prepararSms(): Promise<{ error: string } | { captcha: string }> {
  const respuesta = await llamarFuncion<{ captcha: string }>("verificar-telefono", {
    accion: "preparar",
  });
  return "error" in respuesta ? respuesta : respuesta.datos;
}

export async function enviarSms(
  _anterior: EstadoTelefono,
  captcha: string,
): Promise<EstadoTelefono> {
  const respuesta = await llamarFuncion("verificar-telefono", { accion: "enviar", captcha });
  if ("error" in respuesta) return respuesta;
  refrescar();
  return null;
}

export async function comprobarSms(
  _anterior: EstadoTelefono,
  datos: FormData,
): Promise<EstadoTelefono> {
  const codigo = String(datos.get("codigo") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(codigo)) return { error: "El código tiene 6 números." };

  const respuesta = await llamarFuncion("verificar-telefono", { accion: "comprobar", codigo });
  if ("error" in respuesta) return respuesta;
  refrescar();
  return null;
}
