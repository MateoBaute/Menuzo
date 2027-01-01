// Verifica que el celular de un local sea suyo: Google le manda un código por SMS y lo revisa.
// Corre en Supabase para que la clave de Google nunca llegue al navegador: con ella se
// podrían pedir SMS sin pasar por el tope de envíos.
import { createClient } from "npm:@supabase/supabase-js@2";

const MINUTOS_CODIGO = 10;
const INTENTOS_MAXIMOS = 5;

const claves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!);
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, claves.default, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Local = { id: string; telefono: string | null };

const responder = (datos: unknown, status = 200) => Response.json(datos, { status });
const SIN_CUENTA = "Menuzo todavía no puede mandar SMS. Probá más adelante.";
const SIN_ENVIO = "No pudimos mandar el SMS. Probá de nuevo en unos minutos.";

Deno.serve(async (pedido) => {
  try {
    const local = await buscarLocal(pedido);
    if (!local) return responder({ error: "No autorizado." }, 403);
    const datos = await pedido.json();
    switch (datos.accion) {
      case "preparar":
        return await prepararCaptcha();
      case "enviar":
        return await enviarCodigo(local, String(datos.captcha ?? ""));
      case "comprobar":
        return await comprobarCodigo(local, String(datos.codigo ?? ""));
    }
    return responder({ error: "Acción desconocida." }, 400);
  } catch (error) {
    console.error(error);
    return responder({ error: "Algo falló." }, 500);
  }
});

/** El local activo que administra quien hace el pedido. */
async function buscarLocal(pedido: Request): Promise<Local | null> {
  const token = pedido.headers.get("Authorization")?.replace(/^Bearer /i, "");
  if (!token) return null;
  const { data } = await supabase.auth.getUser(token);
  if (!data.user) return null;
  const { data: administrador, error } = await supabase
    .from("administradores")
    .select("locales!inner(id, telefono)")
    .eq("usuario_id", data.user.id)
    .eq("locales.activo", true)
    .maybeSingle()
    .overrideTypes<{ locales: Local }, { merge: false }>();
  if (error) throw error;
  return administrador?.locales ?? null;
}

/** Un celular uruguayo como lo pide Google. Los de otros países no se verifican: salen más caros. */
function numeroUruguayo(telefono: string | null) {
  const digitos = (telefono ?? "").replace(/[\s().-]/g, "");
  const celular = /^(?:\+?598)?0?(9\d{7})$/.exec(digitos);
  return celular && `+598${celular[1]}`;
}

/** Llama a Google. Devuelve null si todavía no se cargó la clave. */
async function llamarGoogle(metodo: string, cuerpo?: Record<string, unknown>) {
  const clave = Deno.env.get("FIREBASE_CLAVE")?.trim();
  if (!clave) return null;
  const servidor = Deno.env.get("FIREBASE_SERVIDOR") ?? "https://identitytoolkit.googleapis.com";
  const respuesta = await fetch(`${servidor}/v1/${metodo}`, {
    method: cuerpo ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": clave },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(20_000),
  });
  const datos = await respuesta.json();
  if (respuesta.ok) return { datos };
  // Por ejemplo "INVALID_CODE" o "TOO_MANY_ATTEMPTS_TRY_LATER : explicación".
  const error = String(datos.error?.message ?? respuesta.status);
  console.error(`Google rechazó ${metodo}:`, error);
  return { error: error.split(" ")[0] };
}

/** La clave pública del captcha de Google, que se resuelve en el navegador antes de cada SMS. */
async function prepararCaptcha() {
  const google = await llamarGoogle("recaptchaParams");
  if (!google) return responder({ error: SIN_CUENTA }, 409);
  if (!google.datos?.recaptchaSiteKey) return responder({ error: SIN_ENVIO }, 409);
  return responder({ captcha: google.datos.recaptchaSiteKey });
}

async function buscarVerificacion({ id }: Local) {
  const { data, error } = await supabase
    .from("verificaciones_telefono")
    .select()
    .eq("local_id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function enviarCodigo(local: Local, captcha: string) {
  const telefono = numeroUruguayo(local.telefono);
  if (!telefono) return responder({ error: "Solo podemos verificar celulares uruguayos." }, 409);
  const anterior = await buscarVerificacion(local);
  if (anterior?.verificado_en && anterior.telefono === telefono) return responder({ ok: true });

  const { data: permiso, error } = await supabase.rpc("reservar_sms", { de_local: local.id });
  if (error) throw error;
  switch (permiso.motivo) {
    case "espera":
      return responder({ error: "Esperá un minuto antes de pedir otro código." }, 429);
    case "local":
      return responder({ error: "Ya pediste varios códigos hoy. Probá de nuevo mañana." }, 429);
    case "todos":
      return responder({ error: "Hoy ya no podemos mandar más SMS. Probá de nuevo mañana." }, 429);
  }

  // Si Google no contesta, el SMS pudo haber salido: la reserva queda.
  const google = await llamarGoogle("accounts:sendVerificationCode", {
    phoneNumber: telefono,
    recaptchaToken: captcha,
  });
  if (!google?.datos) {
    // No salió nada, así que no cuenta para el tope.
    const { error } = await supabase.from("envios_sms").delete().eq("id", permiso.reserva);
    if (error) console.error("No se pudo devolver la reserva:", error);
    if (!google) return responder({ error: SIN_CUENTA }, 409);
    if (google.error === "TOO_MANY_ATTEMPTS_TRY_LATER") {
      return responder({ error: "Ese número pidió muchos códigos. Probá de nuevo más tarde." }, 429);
    }
    return responder({ error: SIN_ENVIO }, 409);
  }

  const { error: alGuardar } = await supabase.from("verificaciones_telefono").upsert({
    local_id: local.id,
    telefono,
    sesion: google.datos.sessionInfo,
    vence_en: new Date(Date.now() + MINUTOS_CODIGO * 60_000).toISOString(),
    intentos: 0,
    verificado_en: null,
  });
  if (alGuardar) throw alGuardar;
  return responder({ ok: true });
}

async function comprobarCodigo(local: Local, codigo: string) {
  const vencido = responder({ error: "Ese código ya venció. Pedí otro." }, 409);
  const telefono = numeroUruguayo(local.telefono);
  const actual = await buscarVerificacion(local);
  if (!actual || actual.telefono !== telefono) return vencido;
  if (actual.verificado_en) return responder({ ok: true });
  if (Date.parse(actual.vence_en) < Date.now()) return vencido;
  if (actual.intentos >= INTENTOS_MAXIMOS) {
    return responder({ error: "Probaste demasiadas veces. Pedí otro código." }, 429);
  }

  // Se anota antes de probar. Comparar "intentos" evita que varios pedidos juntos prueben de más.
  const { data, error } = await supabase
    .from("verificaciones_telefono")
    .update({ intentos: actual.intentos + 1 })
    .eq("local_id", local.id)
    .eq("sesion", actual.sesion)
    .eq("intentos", actual.intentos)
    .select("local_id");
  if (error) throw error;
  if (data.length === 0) return responder({ error: "Probá de nuevo." }, 409);

  const google = await llamarGoogle("accounts:signInWithPhoneNumber", {
    sessionInfo: actual.sesion,
    code: codigo,
  });
  if (google?.error === "INVALID_CODE") {
    return responder({ error: "Ese código no es correcto." }, 400);
  }
  if (google?.error === "SESSION_EXPIRED") return vencido;
  if (google?.datos?.phoneNumber !== telefono) {
    return responder({ error: "No pudimos revisar el código. Probá de nuevo." }, 409);
  }

  const { error: alGuardar } = await supabase
    .from("verificaciones_telefono")
    .update({ verificado_en: new Date().toISOString() })
    .eq("local_id", local.id)
    .eq("sesion", actual.sesion);
  if (alGuardar) throw alGuardar;
  return responder({ ok: true });
}
