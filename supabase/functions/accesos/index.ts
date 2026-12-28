// Crea los enlaces de un solo uso con los que cada local elige su contraseña.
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
    const { accion, local_id, email } = await pedido.json();
    if (accion === "listar") return responder(await listar());
    if (accion === "enlace") return await crearEnlace(String(local_id), limpiar(email));
    return responder({ error: "Acción desconocida." }, 400);
  } catch (error) {
    console.error(error);
    return responder({ error: "Algo falló." }, 500);
  }
});

const limpiar = (email: unknown) => String(email ?? "").trim().toLowerCase();

async function esDueno(pedido: Request) {
  const token = pedido.headers.get("Authorization")?.replace(/^Bearer /i, "");
  if (!token) return false;
  const { data } = await supabase.auth.getUser(token);
  if (!data.user) return false;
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
    .select("id, nombre, administradores(usuario_id)")
    .order("nombre");
  if (error) throw error;
  return Promise.all(
    data.map(async ({ id, nombre, administradores }) => ({
      id,
      nombre,
      email: administradores[0] ? await buscarEmail(administradores[0].usuario_id) : null,
    })),
  );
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
