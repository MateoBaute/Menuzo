import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Cliente de Supabase con la sesión de quien hace el pedido. Solo para el servidor. */
export async function crearSupabase() {
  const galletas = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => galletas.getAll(),
        setAll(nuevas) {
          try {
            for (const { name, value, options } of nuevas) galletas.set(name, value, options);
          } catch {
            // Las páginas no pueden guardar cookies: de renovar la sesión se ocupa proxy.ts.
          }
        },
      },
    },
  );
}
