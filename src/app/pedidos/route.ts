import { guardarPedido } from "@/menu";

/** Guarda el pedido que el cliente está mandando por WhatsApp. */
export async function POST(request: Request) {
  const pedido = await request.json().catch(() => null);
  if (!pedido || typeof pedido !== "object") return new Response(null, { status: 400 });
  const { error } = await guardarPedido(pedido);
  if (error) {
    console.error("No se pudo guardar el pedido:", error);
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 204 });
}
