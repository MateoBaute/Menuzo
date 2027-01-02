import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlDia } from "@/app/al-dia";
import { Desplegable } from "@/app/animaciones";
import { Marco } from "@/app/marco";
import {
  esFecha,
  formatearFecha,
  formatearMomento,
  hoy,
  inicioDelDia,
  lunesDe,
  sumarDias,
} from "@/fechas";
import { formatearPrecio } from "@/precio";
import { crearSupabase } from "@/supabase";
import { buscarColores } from "../colores";
import styles from "../panel.module.css";
import { type Filtro, Filtros } from "./filtros";

export const metadata: Metadata = { title: "Pedidos | Menuzo" };

const MAXIMO = 300;

type Pedido = {
  id: string;
  creado_en: string;
  entrega: "retiro" | "delivery";
  direccion: string | null;
  aclaracion: string | null;
  lineas: { nombre: string; opcion: string | null; precio: number; cantidad: number }[];
  total: number;
};

/** Lo que se eligió en Filtros. Sin nada elegido, o con algo mal escrito, se ven los de hoy. */
function leerFiltro({ ver, fecha }: Awaited<PageProps<"/panel/pedidos">["searchParams"]>): Filtro {
  if (ver === "fecha" && esFecha(fecha)) return { ver, fecha };
  return { ver: ver === "semana" ? ver : "hoy", fecha: hoy() };
}

const SIN_PEDIDOS = {
  hoy: () => "Todavía no hay pedidos hoy. Cuando un cliente te mande uno, aparece acá.",
  semana: () => "Todavía no hay pedidos esta semana. Cuando un cliente te mande uno, aparece acá.",
  fecha: (fecha: string) => `No hay pedidos del ${formatearFecha(fecha)}.`,
};

export default async function Pedidos({ searchParams }: PageProps<"/panel/pedidos">) {
  const filtro = leerFiltro(await searchParams);
  const desde = filtro.ver === "semana" ? lunesDe(filtro.fecha) : filtro.fecha;
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const [{ data: pedidos, error }, colores] = await Promise.all([
    // Los permisos de la base hacen que cada administrador reciba solo los de su local.
    supabase
      .from("pedidos")
      .select("id, creado_en, entrega, direccion, aclaracion, lineas, total")
      .gte("creado_en", inicioDelDia(desde))
      .lt("creado_en", inicioDelDia(sumarDias(filtro.fecha, 1)))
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
        <Filtros filtro={filtro} hoy={hoy()} />
        {pedidos.length === 0 ? (
          <div className={styles.vacio}>
            <p>{SIN_PEDIDOS[filtro.ver](filtro.fecha)}</p>
          </div>
        ) : (
          <>
            <p className={styles.indicacion}>
              Tocá un pedido para ver el detalle. Confirmalo por WhatsApp: acá aparece aunque el
              cliente no haya llegado a mandarte el mensaje.
            </p>
            <ul key={`${filtro.ver} ${filtro.fecha}`} className={`${styles.pedidos} aparece`}>
              {pedidos.map((pedido) => (
                <li key={pedido.id} className={styles.desplegable}>
                  <FichaPedido pedido={pedido} />
                </li>
              ))}
            </ul>
            {pedidos.length === MAXIMO && (
              <p className={styles.ayuda}>
                Se muestran los últimos {MAXIMO} pedidos.
                {filtro.ver === "semana" && " Para ver los anteriores, elegí una fecha."}
              </p>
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
