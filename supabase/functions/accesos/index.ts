// Lo que solo puede hacer quien maneja Menuzo: dar de alta, de baja y eliminar locales,
// anotar pagos y crear los enlaces con los que cada local elige su contraseña.
// Corre en Supabase para que la clave secreta nunca pase por la app.
import { createClient } from "npm:@supabase/supabase-js@2";

const claves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!);
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, claves.default, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const responder = (datos: unknown, status = 200) => Response.json(datos, { status });

Deno.serve(async (pedido) => {
  try {
    if (!(await esDueno(pedido))) return responder({ error: "No autorizado." }, 403);
    const datos = await pedido.json();
    switch (datos.accion) {
      case "listar":
        return responder(await listar());
      case "crear":
        return await crearLocal(texto(datos.nombre), texto(datos.ruta));
      case "estado":
        return await cambiarLocal(texto(datos.local_id), { activo: datos.activo === true });
      case "eliminar":
        return await eliminarLocal(texto(datos.local_id));
      case "pago":
        return await guardarPago(texto(datos.local_id), texto(datos.pagado_hasta));
      case "enlace":
        return await crearEnlace(texto(datos.local_id), texto(datos.email).toLowerCase());
    }
    return responder({ error: "Acción desconocida." }, 400);
  } catch (error) {
    console.error(error);
    return responder({ error: "Algo falló." }, 500);
  }
});

const texto = (valor: unknown) => String(valor ?? "").trim();

async function esDueno(pedido: Request) {
  const token = pedido.headers.get("Authorization")?.replace(/^Bearer /i, "");
  if (!token) return false;
  const { data } = await supabase.auth.getUser(token);
  if (!data.user) return false;
  // aal2: además de la contraseña, escribió el código de su celular.
  const { data: sesion } = await supabase.auth.getClaims(token);
  if (sesion?.claims.aal !== "aal2") return false;
  const { data: dueno, error } = await supabase
    .from("duenos")
    .select("usuario_id")
    .eq("usuario_id", data.user.id)
    .maybeSingle();
  if (error) throw error;
  return Boolean(dueno);
}

async function buscarEmail(usuario_id: string) {
  const { data, error } = await supabase.auth.admin.getUserById(usuario_id);
  if (error) throw error;
  return data.user.email!;
}

/** Todos los locales, con el email de quien administra cada uno. */
async function listar() {
  const { data, error } = await supabase
    .from("locales")
    .select("id, ruta, nombre, activo, pagado_hasta, administradores(usuario_id)")
    .order("nombre");
  if (error) throw error;
  return Promise.all(
    data.map(async ({ administradores, ...local }) => ({
      ...local,
      email: administradores[0] ? await buscarEmail(administradores[0].usuario_id) : null,
    })),
  );
}

async function crearLocal(nombre: string, ruta: string) {
  if (!nombre) return responder({ error: "Escribí el nombre del local." }, 400);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ruta)) {
    return responder(
      { error: "La dirección va en minúsculas, sin espacios ni tildes. Por ejemplo: mi-local." },
      400,
    );
  }
  const { error } = await supabase.from("locales").insert({ nombre, ruta });
  // 23505: la ruta no se puede repetir.
  if (error?.code === "23505") {
    return responder({ error: "Esa dirección ya la usa otro local." }, 409);
  }
  if (error) throw error;
  return responder({ ok: true });
}

async function cambiarLocal(
  local_id: string,
  cambios: { activo: boolean } | { pagado_hasta: string | null },
) {
  const { data, error } = await supabase
    .from("locales")
    .update(cambios)
    .eq("id", local_id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) return responder({ error: "Ese local ya no existe." }, 404);
  return responder({ ok: true });
}

/**
 * Borra para siempre el local con su usuario, sus fotos, sus categorías y sus productos.
 * El local va último: si algo falla antes, sigue en la lista y se puede volver a intentar.
 */
async function eliminarLocal(local_id: string) {
  const { data: local, error } = await supabase
    .from("locales")
    .select("id, administradores(usuario_id)")
    .eq("id", local_id)
    .maybeSingle();
  if (error) throw error;
  if (!local) return responder({ error: "Ese local ya no existe." }, 404);

  for (const { usuario_id } of local.administradores) {
    const { data: dueno, error: alBuscar } = await supabase
      .from("duenos")
      .select("usuario_id")
      .eq("usuario_id", usuario_id)
      .maybeSingle();
    if (alBuscar) throw alBuscar;
    // Quien maneja Menuzo nunca pierde su usuario, aunque también administre un local.
    if (dueno) continue;
    const { error: alBorrar } = await supabase.auth.admin.deleteUser(usuario_id);
    if (alBorrar) throw alBorrar;
  }

  await borrarFotos(local.id);

  // Las categorías y los productos se borran junto con el local.
  const { error: alEliminar } = await supabase.from("locales").delete().eq("id", local.id);
  if (alEliminar) throw alEliminar;
  return responder({ ok: true });
}

async function borrarFotos(local_id: string) {
  const fotos = supabase.storage.from("fotos");
  while (true) {
    const { data, error } = await fotos.list(local_id, { limit: 1000 });
    if (error) throw error;
    if (data.length === 0) return;
    const { data: borradas, error: alBorrar } = await fotos.remove(
      data.map(({ name }) => `${local_id}/${name}`),
    );
    if (alBorrar) throw alBorrar;
    if (borradas.length === 0) throw new Error(`No se pudieron borrar las fotos de ${local_id}.`);
  }
}

/** Sin fecha, el local queda como que no pagó. */
async function guardarPago(local_id: string, fecha: string) {
  if (fecha && (!/^20\d\d-\d\d-\d\d$/.test(fecha) || Number.isNaN(Date.parse(fecha)))) {
    return responder({ error: "Revisá la fecha." }, 400);
  }
  return await cambiarLocal(local_id, { pagado_hasta: fecha || null });
}

/** Si el local todavía no tiene usuario, lo crea sin contraseña y lo une al local. */
async function crearEnlace(local_id: string, email: string) {
  const { data: administrador, error } = await supabase
    .from("administradores")
    .select("usuario_id")
    .eq("local_id", local_id)
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  if (administrador) {
    const suEmail = await buscarEmail(administrador.usuario_id);
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: suEmail,
    });
    if (error) throw error;
    return responder({ email: suEmail, tipo: "recovery", token: data.properties.hashed_token });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return responder({ error: "Escribí un email válido." }, 400);
  }
  const invitacion = await supabase.auth.admin.generateLink({ type: "invite", email });
  if (invitacion.error) {
    if (invitacion.error.code === "email_exists") {
      return responder({ error: "Ese email ya tiene un usuario. Usá otro." }, 409);
    }
    throw invitacion.error;
  }
  const { user, properties } = invitacion.data;
  const union = await supabase
    .from("administradores")
    .insert({ usuario_id: user.id, local_id });
  if (union.error) {
    // Sin local, el usuario no sirve y dejaría ocupado el email.
    await supabase.auth.admin.deleteUser(user.id);
    throw union.error;
  }
  return responder({ email, tipo: "invite", token: properties.hashed_token });
}
