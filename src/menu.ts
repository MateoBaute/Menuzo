import { createClient } from "@supabase/supabase-js";
import { cache } from "react";

export type Opcion = { nombre: string; precio: number };
export type Horario = { dias: string; horas: string };

export type Producto = {
  id: string;
  nombre: string;
  descripcion: string | null;
  /** Un producto tiene precio u opciones, nunca las dos cosas. */
  precio: number | null;
  opciones: Opcion[] | null;
  foto: string;
  agotado: boolean;
};

export type Categoria = {
  id: string;
  nombre: string;
  descripcion: string | null;
  productos: Producto[];
};

export type Local = {
  id: string;
  nombre: string;
  descripcion: string;
  direccion: string;
  telefono: string | null;
  logo: string | null;
  horarios: Horario[];
  color_principal: string;
  color_acento: string;
  ejemplo: boolean;
};

/** Sin sesión: lee como cualquier visitante, así que solo llegan los locales activos. */
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

export async function listarLocales() {
  const { data, error } = await supabase
    .from("locales")
    .select("ruta, nombre, descripcion, categorias(productos(foto))")
    .order("nombre")
    .order("orden", { referencedTable: "categorias" })
    .order("orden", { referencedTable: "categorias.productos" })
    .limit(1, { referencedTable: "categorias.productos" });
  if (error) throw error;
  return data.map(({ categorias, ...local }) => ({
    ...local,
    /** La de su primer producto, si ya cargó alguno. */
    foto: categorias.flatMap(({ productos }) => productos)[0]?.foto as string | undefined,
  }));
}

/** El local que se abre en /n/[ruta], o null si no existe o está en pausa. */
export const buscarLocal = cache(async (ruta: string) => {
  const { data, error } = await supabase
    .from("locales")
    .select(
      "id, nombre, descripcion, direccion, telefono, logo, horarios, color_principal, color_acento, ejemplo",
    )
    .eq("ruta", ruta)
    .maybeSingle()
    .overrideTypes<Local, { merge: false }>();
  if (error) throw error;
  return data;
});

/** Las categorías del local que tienen productos, en orden. */
export async function buscarCategorias(local_id: string) {
  const { data, error } = await supabase
    .from("categorias")
    .select(
      "id, nombre, descripcion, productos(id, nombre, descripcion, precio, opciones, foto, agotado)",
    )
    .eq("local_id", local_id)
    .order("orden")
    .order("orden", { referencedTable: "productos" })
    .overrideTypes<Categoria[], { merge: false }>();
  if (error) throw error;
  return data.filter(({ productos }) => productos.length > 0);
}

/** Lo que manda el navegador del cliente. Lo revisa la base, que pone los nombres y precios. */
export type PedidoNuevo = {
  id: string;
  local: string;
  lineas: { producto: string; opcion: string | null; cantidad: number }[];
  entrega: "retiro" | "delivery";
  direccion: string;
  aclaracion: string;
};

export function guardarPedido(pedido: PedidoNuevo) {
  return supabase.rpc("crear_pedido", {
    p_id: pedido.id,
    p_local: pedido.local,
    p_lineas: pedido.lineas,
    p_entrega: pedido.entrega,
    p_direccion: pedido.direccion,
    p_aclaracion: pedido.aclaracion,
  });
}
