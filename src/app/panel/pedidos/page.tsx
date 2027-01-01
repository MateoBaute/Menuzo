import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlDia } from "@/app/al-dia";
import { Desplegable } from "@/app/animaciones";
import { Marco } from "@/app/marco";
import { formatearMomento } from "@/fechas";
import { formatearPrecio } from "@/precio";
import { crearSupabase } from "@/supabase";
import { buscarColores } from "../colores";
import styles from "../panel.module.css";

export const metadata: Metadata = { title: "Pedidos | Menuzo" };

const MAXIMO = 100;

type Pedido = {
  id: string;
  creado_en: string;
  entrega: "retiro" | "delivery";
  direccion: string | null;
  aclaracion: string | null;
  lineas: { nombre: string; opcion: string | null; precio: number; cantidad: number }[];
  total: number;
};

export default async function Pedidos() {
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: pedidos, error }, colores] = await Promise.all([
    // Los permisos de la base hacen que cada administrador reciba solo los de su local.
    supabase
      .from("pedidos")
      .select("id, creado_en, entrega, direccion, aclaracion, lineas, total")
      .order("creado_en", { ascending: false })
      .limit(MAXIMO)
      .overrideTypes<Pedido[], { merge: false }>(),
    buscarColores(supabase),
  ]);
  if (error) throw error;

  return (
    <Marco apartado="/panel/pedidos" conSesion colores={colores}>
      <AlDia cada={30} />
      <main className={styles.pagina}>
        <h1>Pedidos</h1>
        {pedidos.length === 0 ? (
          <div className={styles.vacio}>
            <p>Todavía no hay pedidos. Cuando un cliente te mande uno, aparece acá.</p>
          </div>
        ) : (
          <>
            <p>
              Tocá un pedido para ver el detalle. Confirmalo por WhatsApp: acá aparece aunque el
              cliente no haya llegado a mandarte el mensaje.
            </p>
            <ul className={styles.pedidos}>
              {pedidos.map((pedido) => (
                <li key={pedido.id} className={styles.desplegable}>
                  <FichaPedido pedido={pedido} />
                </li>
              ))}
            </ul>
            {pedidos.length === MAXIMO && (
              <p className={styles.ayuda}>Se muestran los últimos {MAXIMO} pedidos.</p>
            )}
          </>
        )}
      </main>
    </Marco>
  );
}

function FichaPedido({ pedido }: { pedido: Pedido }) {
  const { creado_en, entrega, direccion, aclaracion, lineas, total } = pedido;
  const unidades = lineas.reduce((suma, { cantidad }) => suma + cantidad, 0);
  return (
    <Desplegable>
      <summary>
        <strong>{formatearMomento(creado_en)}</strong>
        <span>
          {entrega === "delivery" ? "Delivery" : "Retira"} ·{" "}
          {unidades === 1 ? "1 producto" : `${unidades} productos`} · {formatearPrecio(total)}
        </span>
      </summary>
      <ul className={styles.lineas}>
        {lineas.map(({ nombre, opcion, precio, cantidad }, i) => (
          <li key={i}>
            <b>{cantidad} x</b>
            <span>
              {nombre}
              {opcion && <small>{opcion}</small>}
            </span>
            <span>{formatearPrecio(precio * cantidad)}</span>
          </li>
        ))}
        <li>
          <strong>Total</strong>
          <strong>{formatearPrecio(total)}</strong>
        </li>
      </ul>
      <dl className={styles.detalle}>
        <dt>Entrega</dt>
        <dd>
          {entrega === "delivery"
            ? `Delivery a ${direccion}. El total no incluye el envío.`
            : "Pasa a retirarlo por el local."}
        </dd>
        <dt>Aclaraciones</dt>
        <dd>{aclaracion ?? "Sin aclaraciones."}</dd>
      </dl>
    </Desplegable>
  );
}
