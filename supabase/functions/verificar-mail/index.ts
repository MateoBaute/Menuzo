// Verifica que el mail del administrador de un local sea suyo: le manda un código y lo revisa.
// Corre en Supabase para que la clave del correo nunca pase por la app.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@11";

const MINUTO = 60 * 1000;
const DIA = 24 * 60 * MINUTO;
const MINUTOS_CODIGO = 15;
const INTENTOS_MAXIMOS = 5;
const ENVIOS_POR_DIA = 5;

const claves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!);
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, claves.default, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Usuario = { id: string; email: string };

const responder = (datos: unknown, status = 200) => Response.json(datos, { status });
const fecha = (milisegundos: number) => new Date(milisegundos).toISOString();

Deno.serve(async (pedido) => {
  try {
    const usuario = await buscarAdministrador(pedido);
    if (!usuario) return responder({ error: "No autorizado." }, 403);
    const datos = await pedido.json();
    switch (datos.accion) {
      case "enviar":
        return await enviarCodigo(usuario);
      case "comprobar":
        return await comprobarCodigo(usuario, String(datos.codigo ?? ""));
    }
    return responder({ error: "Acción desconocida." }, 400);
  } catch (error) {
    console.error(error);
    return responder({ error: "Algo falló." }, 500);
  }
});

/** Quien hace el pedido, si administra un local activo. */
async function buscarAdministrador(pedido: Request): Promise<Usuario | null> {
  const token = pedido.headers.get("Authorization")?.replace(/^Bearer /i, "");
  if (!token) return null;
  const { data } = await supabase.auth.getUser(token);
  if (!data.user?.email) return null;
  const { data: administrador, error } = await supabase
    .from("administradores")
    .select("locales!inner(activo)")
    .eq("usuario_id", data.user.id)
    .eq("locales.activo", true)
    .maybeSingle();
  if (error) throw error;
  return administrador && { id: data.user.id, email: data.user.email };
}

async function buscarVerificacion({ id }: Usuario) {
  const { data, error } = await supabase
    .from("verificaciones_mail")
    .select()
    .eq("usuario_id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function enviarCodigo(usuario: Usuario) {
  const anterior = await buscarVerificacion(usuario);
  if (anterior?.verificado_en && anterior.email === usuario.email) return responder({ ok: true });

  const correo = prepararCorreo();
  if (!correo) {
    return responder({ error: "Menuzo todavía no puede mandar mails. Probá más adelante." }, 409);
  }

  const ahora = Date.now();
  const espera = responder({ error: "Esperá un minuto antes de pedir otro código." }, 429);
  if (anterior && ahora - Date.parse(anterior.enviado_en) < MINUTO) return espera;
  const mismoDia = anterior && ahora - Date.parse(anterior.primer_envio) < DIA;
  if (mismoDia && anterior.envios >= ENVIOS_POR_DIA) {
    return responder({ error: "Ya pediste varios códigos hoy. Probá de nuevo mañana." }, 429);
  }

  const codigo = crearCodigo();
  const nueva = {
    email: usuario.email,
    codigo_hash: await cifrar(usuario, codigo),
    enviado_en: fecha(ahora),
    vence_en: fecha(ahora + MINUTOS_CODIGO * MINUTO),
    intentos: 0,
    envios: mismoDia ? anterior.envios + 1 : 1,
    primer_envio: mismoDia ? anterior.primer_envio : fecha(ahora),
    verificado_en: null,
  };
  // Se anota antes de mandar. Si llegan dos pedidos juntos, solo uno lo logra.
  const tabla = supabase.from("verificaciones_mail");
  const { data, error } = anterior
    ? await tabla
      .update(nueva)
      .eq("usuario_id", usuario.id)
      .eq("enviado_en", anterior.enviado_en)
      .select("usuario_id")
    : await tabla.insert({ usuario_id: usuario.id, ...nueva }).select("usuario_id");
  // 23505: el otro pedido ya creó la fila.
  if (error?.code === "23505" || data?.length === 0) return espera;
  if (error) throw error;

  try {
    await correo.sendMail({
      to: usuario.email,
      subject: `${codigo} es tu código de Menuzo`,
      text: [
        `Tu código para verificar el mail es ${codigo}.`,
        `Escribilo en "Datos del local", en tu panel de Menuzo. Vence en ${MINUTOS_CODIGO} minutos.`,
        "Si no lo pediste, no hagas nada.",
      ].join("\n\n"),
    });
  } catch (error) {
    console.error("No se pudo mandar el mail:", error);
    // Como no salió nada, queda todo como antes y se puede reintentar enseguida.
    const { error: alDeshacer } = anterior
      ? await supabase.from("verificaciones_mail").update(anterior).eq("usuario_id", usuario.id)
      : await supabase.from("verificaciones_mail").delete().eq("usuario_id", usuario.id);
    if (alDeshacer) console.error("No se pudo deshacer el envío:", alDeshacer);
    return responder({ error: "No pudimos mandar el mail. Probá de nuevo en unos minutos." }, 409);
  }
  return responder({ ok: true });
}

async function comprobarCodigo(usuario: Usuario, codigo: string) {
  const actual = await buscarVerificacion(usuario);
  if (actual?.verificado_en && actual.email === usuario.email) return responder({ ok: true });
  if (!actual || actual.email !== usuario.email || Date.parse(actual.vence_en) < Date.now()) {
    return responder({ error: "Ese código ya venció. Pedí otro." }, 409);
  }
  if (actual.intentos >= INTENTOS_MAXIMOS) {
    return responder({ error: "Probaste demasiadas veces. Pedí otro código." }, 429);
  }

  const correcto = (await cifrar(usuario, codigo)) === actual.codigo_hash;
  // Comparar "intentos" evita que varios pedidos juntos prueben códigos de más.
  const { data, error } = await supabase
    .from("verificaciones_mail")
    .update({
      intentos: actual.intentos + 1,
      ...(correcto && { verificado_en: fecha(Date.now()) }),
    })
    .eq("usuario_id", usuario.id)
    .eq("codigo_hash", actual.codigo_hash)
    .eq("intentos", actual.intentos)
    .select("usuario_id");
  if (error) throw error;
  if (data.length === 0) return responder({ error: "Probá de nuevo." }, 409);
  if (!correcto) return responder({ error: "Ese código no es correcto." }, 400);
  return responder({ ok: true });
}

function crearCodigo() {
  const [numero] = crypto.getRandomValues(new Uint32Array(1));
  return String(numero % 1_000_000).padStart(6, "0");
}

async function cifrar({ id }: Usuario, codigo: string) {
  const datos = new TextEncoder().encode(`${id}:${codigo}`);
  const hash = await crypto.subtle.digest("SHA-256", datos);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Los datos de la cuenta que manda los mails están en los secretos de la función. Con Gmail
 * alcanzan SMTP_USUARIO y SMTP_CLAVE. Supabase no deja usar los puertos 25 y 587.
 */
function prepararCorreo() {
  const user = Deno.env.get("SMTP_USUARIO")?.trim();
  // Google muestra la contraseña de aplicación con espacios, que no son parte de ella.
  const pass = Deno.env.get("SMTP_CLAVE")?.replace(/\s/g, "");
  if (!user || !pass) return null;
  const port = Number(Deno.env.get("SMTP_PUERTO") ?? 465);
  return nodemailer.createTransport(
    {
      host: Deno.env.get("SMTP_SERVIDOR") ?? "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    },
    { from: { name: "Menuzo", address: Deno.env.get("SMTP_DESDE") ?? user } },
  );
}
