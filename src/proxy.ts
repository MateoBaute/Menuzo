import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const SIN_SESION = ["/panel/entrar", "/panel/clave"];

/** Renueva la sesión de los paneles y manda a la pantalla de entrada a quien no entró. */
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(nuevas, encabezados) {
          for (const { name, value } of nuevas) request.cookies.set(name, value);
          respuesta = NextResponse.next({ request });
          for (const { name, value, options } of nuevas) respuesta.cookies.set(name, value, options);
          // Evitan que un caché guarde la respuesta con la sesión de alguien.
          for (const [nombre, valor] of Object.entries(encabezados)) {
            respuesta.headers.set(nombre, valor);
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();

  if (!data && !SIN_SESION.includes(request.nextUrl.pathname)) {
    const entrada = NextResponse.redirect(new URL("/panel/entrar", request.url));
    for (const galleta of respuesta.cookies.getAll()) entrada.cookies.set(galleta);
    return entrada;
  }
  return respuesta;
}

export const config = { matcher: ["/panel/:path*", "/admin/:path*"] };
