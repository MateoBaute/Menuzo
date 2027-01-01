"use client";

import Image from "next/image";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { cerrar, Despliegue, Lista, Ventana } from "@/app/animaciones";
import type { PedidoNuevo, Producto } from "@/menu";
import { formatearPrecio } from "@/precio";
import { enlaceWhatsApp } from "@/whatsapp";
import { CampoDireccion } from "./direccion";
import styles from "./pedido.module.css";

const CANTIDAD_MAXIMA = 99;

/** Si el mismo pedido se manda de nuevo antes de esto, es un reintento y no otro pedido. */
const REINTENTO = 10 * 60 * 1000;

/** Lo que eligió el cliente. El precio no se guarda: siempre sale del menú actual. */
type Linea = { producto: string; opcion: string | null; nombre: string; cantidad: number };
type Elegido = Omit<Linea, "cantidad">;

type Entrega = "retiro" | "delivery";

type Contexto = {
  cantidadDe: (elegido: Elegido) => number;
  cambiar: (elegido: Elegido, cantidad: number) => void;
  lineas: (Linea & { precio: number | null })[];
  unidades: number;
  total: number;
  abrir: () => void;
};

const ContextoPedido = createContext<Contexto | null>(null);

const esLaMisma = (a: Elegido, b: Elegido) => a.producto === b.producto && a.opcion === b.opcion;

type Props = {
  local: { id: string; nombre: string };
  /** El WhatsApp del local, como lo devuelve numeroWhatsApp. */
  numero: string;
  productos: Pick<Producto, "id" | "nombre" | "precio" | "opciones" | "foto" | "agotado">[];
  children: ReactNode;
};

/** El carrito del menú: guarda lo elegido y lo manda al WhatsApp del local. */
export function Pedido({ local, numero, productos, children }: Props) {
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [aclaracion, setAclaracion] = useState("");
  const [direccion, setDireccion] = useState("");
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [falta, setFalta] = useState<"entrega" | "direccion" | null>(null);
  const campoEntrega = useRef<HTMLInputElement>(null);
  const campoDireccion = useRef<HTMLInputElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const confirmacion = useRef<HTMLDialogElement>(null);
  const clave = `pedido-${local.id}`;

  // El pedido sobrevive a recargar la página y se olvida al cerrar la pestaña.
  useEffect(() => {
    try {
      setLineas(JSON.parse(sessionStorage.getItem(clave) ?? "[]"));
    } catch {
      // Sin acceso al almacenamiento, el pedido dura lo que dure la página abierta.
    }
  }, [clave]);

  async function guardar(nuevas: Linea[]) {
    // Primero se va la ventana, así no se la ve vaciarse.
    if (nuevas.length === 0) await cerrar(dialogo.current);
    setLineas(nuevas);
    try {
      sessionStorage.setItem(clave, JSON.stringify(nuevas));
    } catch {
      // Igual que al leer.
    }
  }

  function cambiar(elegido: Elegido, cantidad: number) {
    const existe = lineas.some((linea) => esLaMisma(linea, elegido));
    const nuevas = existe
      ? lineas.map((linea) => (esLaMisma(linea, elegido) ? { ...linea, cantidad } : linea))
      : [...lineas, { ...elegido, cantidad }];
    guardar(nuevas.filter((linea) => linea.cantidad > 0));
  }

  const cantidadDe = (elegido: Elegido) =>
    lineas.find((linea) => esLaMisma(linea, elegido))?.cantidad ?? 0;

  /** Precio actual, o null si el producto se agotó o ya no está en el menú. */
  function precioDe({ producto: id, opcion }: Elegido) {
    const producto = productos.find((candidato) => candidato.id === id);
    if (!producto || producto.agotado) return null;
    if (opcion === null) return producto.precio;
    return producto.opciones?.find(({ nombre }) => nombre === opcion)?.precio ?? null;
  }

  const conPrecio = lineas.map((linea) => ({
    ...linea,
    precio: precioDe(linea),
    foto: productos.find(({ id }) => id === linea.producto)?.foto,
  }));
  const disponibles = conPrecio.flatMap(({ precio, foto: _, ...linea }) =>
    precio === null ? [] : [{ ...linea, subtotal: precio * linea.cantidad }],
  );
  const total = disponibles.reduce((suma, { subtotal }) => suma + subtotal, 0);
  const unidades = disponibles.reduce((suma, { cantidad }) => suma + cantidad, 0);

  // Con el formato de WhatsApp: *negrita*, "- " para listas y "> " para citas.
  const mensaje = [
    `¡Hola, *${local.nombre.trim()}* 👋! Quiero hacer este pedido:`,
    [
      "*Detalle*",
      ...disponibles.map(
        (linea) => `- ${linea.cantidad} x ${titulo(linea)}: ${formatearPrecio(linea.subtotal)}`,
      ),
    ].join("\n"),
    `💵 *Total: ${formatearPrecio(total)}*`,
    ...(aclaracion.trim() ? [`*Aclaraciones*\n${aclaracion.trim().replace(/^/gm, "> ")}`] : []),
    entrega === "delivery"
      ? `*Delivery*\n📍 ${direccion.trim()}\n¿El envío tiene costo extra?`
      : "*Retiro en el local*",
    "¡Muchas gracias!",
  ].join("\n\n");

  /** Deja el pedido en el panel del local. Si falla, el de WhatsApp sale igual. */
  function registrar() {
    if (!entrega) return;
    const ahora = Date.now();
    let id: string = crypto.randomUUID();
    try {
      const claveEnviado = `enviado-${local.id}`;
      const enviado = JSON.parse(sessionStorage.getItem(claveEnviado) ?? "null");
      if (enviado?.mensaje === mensaje && ahora - enviado.momento < REINTENTO) id = enviado.id;
      else sessionStorage.setItem(claveEnviado, JSON.stringify({ id, mensaje, momento: ahora }));
    } catch {
      // Sin acceso al almacenamiento, un reintento se guarda como otro pedido.
    }
    const pedido: PedidoNuevo = {
      id,
      local: local.id,
      lineas: disponibles.map(({ producto, opcion, cantidad }) => ({ producto, opcion, cantidad })),
      entrega,
      direccion,
      aclaracion,
    };
    // keepalive: termina de salir aunque el celular pase a WhatsApp.
    fetch("/pedidos", { method: "POST", body: JSON.stringify(pedido), keepalive: true }).catch(
      () => {},
    );
  }

  /** Pregunta si está seguro o, si falta un dato, lleva al cliente a completarlo. */
  function confirmar() {
    const dato = !entrega
      ? "entrega"
      : entrega === "delivery" && !direccion.trim()
        ? "direccion"
        : null;
    setFalta(dato);
    if (!dato) return confirmacion.current?.showModal();
    (dato === "entrega" ? campoEntrega : campoDireccion).current?.focus();
  }

  return (
    <ContextoPedido
      value={{
        cantidadDe,
        cambiar,
        lineas: conPrecio,
        unidades,
        total,
        abrir: () => dialogo.current?.showModal(),
      }}
    >
      {children}
      <Despliegue abierto={lineas.length > 0} className={styles.barra}>
        <VerPedido unidades={unidades} total={total} abrir={() => dialogo.current?.showModal()} />
      </Despliegue>
      <Ventana ref={dialogo} className={styles.dialogo} aria-labelledby="titulo-pedido">
        <div className={styles.contenido}>
          <div className={styles.titulo}>
            <h2 id="titulo-pedido">Tu pedido</h2>
            <button type="button" onClick={() => cerrar(dialogo.current)}>
              Seguir eligiendo
            </button>
          </div>
          <ul>
            <Lista>
              {conPrecio.map(({ precio, foto, ...linea }) => (
                <li key={`${linea.producto} ${linea.opcion}`}>
                  {foto && <Image src={foto} alt="" width={76} height={76} />}
                  <div>
                    <h3>{linea.nombre}</h3>
                    {linea.opcion && <p>{linea.opcion}</p>}
                    <p>
                      {precio === null
                        ? "Ya no está disponible"
                        : formatearPrecio(precio * linea.cantidad)}
                    </p>
                  </div>
                  {precio === null ? (
                    <button
                      type="button"
                      className={styles.quitar}
                      aria-label={`Quitar ${titulo(linea)}`}
                      onClick={() => cambiar(linea, 0)}
                    >
                      Quitar
                    </button>
                  ) : (
                    <Cantidad {...linea} />
                  )}
                </li>
              ))}
            </Lista>
          </ul>
          <fieldset
            className={styles.entrega}
            aria-describedby={falta === "entrega" ? "falta-entrega" : undefined}
          >
            <legend>¿Cómo lo querés?</legend>
            {(["retiro", "delivery"] as const).map((opcion, i) => (
              <label key={opcion}>
                <input
                  ref={i === 0 ? campoEntrega : undefined}
                  type="radio"
                  name="entrega"
                  checked={entrega === opcion}
                  onChange={() => {
                    setEntrega(opcion);
                    setFalta(null);
                  }}
                />
                {opcion === "retiro" ? "Paso a retirar" : "Delivery"}
              </label>
            ))}
          </fieldset>
          <Despliegue abierto={falta === "entrega"}>
            <p id="falta-entrega" role="alert" className={styles.error}>
              Elegí si pasás a retirar o si es delivery.
            </p>
          </Despliegue>
          <Despliegue abierto={entrega === "delivery"}>
            <CampoDireccion
              valor={direccion}
              alCambiar={(nueva) => {
                setDireccion(nueva);
                setFalta(null);
              }}
              falta={falta === "direccion"}
              campo={campoDireccion}
            />
          </Despliegue>
          <label>
            Aclaraciones (opcional)
            <textarea
              value={aclaracion}
              onChange={(evento) => setAclaracion(evento.target.value)}
              placeholder="Por ejemplo: sin cebolla"
              maxLength={300}
              rows={2}
            />
          </label>
          <p className={styles.total}>
            <span>Total</span>
            <span key={total} className="salto">
              {formatearPrecio(total)}
            </span>
          </p>
          <Despliegue abierto={entrega === "delivery"}>
            <p className={styles.envio}>
              No incluye el envío. En el mensaje le preguntamos al local si tiene costo extra.
            </p>
          </Despliegue>
          {disponibles.length > 0 && (
            <>
              <button type="button" className={styles.enviar} onClick={confirmar}>
                Finalizar y enviar pedido
              </button>
              <p className={styles.ayuda}>
                Se abre WhatsApp con el pedido escrito. Falta que toques enviar. El local también lo
                guarda en su panel.
              </p>
            </>
          )}
          <button type="button" className={styles.vaciar} onClick={() => guardar([])}>
            Vaciar pedido
          </button>
        </div>
      </Ventana>
      <Ventana
        ref={confirmacion}
        className={styles.confirmacion}
        aria-labelledby="titulo-confirmacion"
      >
        <div>
          <h2 id="titulo-confirmacion">¿Seguro que querés enviar el pedido?</h2>
          <p>
            Son {formatearPrecio(total)}
            {entrega === "delivery"
              ? `, sin contar el envío, para delivery a ${direccion.trim()}.`
              : " y pasás a retirarlo por el local."}
          </p>
          <div>
            <button type="button" onClick={() => cerrar(confirmacion.current)}>
              Volver
            </button>
            {/* Es un enlace para que el celular abra WhatsApp sin bloquearlo. */}
            <a
              href={enlaceWhatsApp(numero, mensaje)}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                registrar();
                cerrar(confirmacion.current);
              }}
            >
              Sí, enviar
            </a>
          </div>
        </div>
      </Ventana>
    </ContextoPedido>
  );
}

const titulo = ({ nombre, opcion }: Elegido) => (opcion ? `${nombre} (${opcion})` : nombre);

/** Abre el pedido y muestra cuánto lleva. */
function VerPedido({ unidades, total, abrir }: Pick<Contexto, "unidades" | "total" | "abrir">) {
  return (
    <button type="button" className={styles.ver} onClick={abrir}>
      <span className={styles.unidades}>
        <span key={unidades} className="salto">
          {unidades}
        </span>
      </span>
      <span>Ver pedido</span>
      <strong>{formatearPrecio(total)}</strong>
    </button>
  );
}

/** El pedido siempre a la vista, al costado. Solo en pantallas anchas. */
export function ResumenPedido() {
  const pedido = useContext(ContextoPedido);
  if (!pedido) return null;
  return (
    <aside className={styles.resumen} aria-label="Tu pedido">
      <h2>Tu pedido</h2>
      <Despliegue abierto={pedido.lineas.length === 0}>
        <p>Tocá el + de un plato para empezar.</p>
      </Despliegue>
      <ul>
        <Lista>
          {pedido.lineas.map(({ precio, ...linea }) => (
            <li key={`${linea.producto} ${linea.opcion}`}>
              <div>
                <h3>{linea.nombre}</h3>
                {linea.opcion && <p>{linea.opcion}</p>}
                <p>
                  {precio === null
                    ? "Ya no está disponible"
                    : formatearPrecio(precio * linea.cantidad)}
                </p>
              </div>
              {precio !== null && <Cantidad {...linea} />}
            </li>
          ))}
        </Lista>
      </ul>
      <Despliegue abierto={pedido.lineas.length > 0}>
        <p className={styles.total}>
          <span>Total</span>
          <span key={pedido.total} className="salto">
            {formatearPrecio(pedido.total)}
          </span>
        </p>
        <button type="button" className={styles.enviar} onClick={pedido.abrir}>
          Continuar
        </button>
      </Despliegue>
    </aside>
  );
}

/** Dice cuánto hay en el pedido de cada cosa, o es null si el local no recibe pedidos. */
export const useCantidad = () => useContext(ContextoPedido)?.cantidadDe ?? null;

/** Botón para sumar un producto. Con algo elegido, también deja restar. Corta: solo dice "+". */
export function Cantidad({ producto, opcion, nombre, corta }: Elegido & { corta?: boolean }) {
  const pedido = useContext(ContextoPedido);
  // El local no recibe pedidos.
  if (!pedido) return null;

  const elegido = { producto, opcion, nombre };
  const cantidad = pedido.cantidadDe(elegido);
  return (
    <div className={corta ? `${styles.cantidad} ${styles.corta}` : styles.cantidad}>
      <div className="pliegue" data-abierto={cantidad > 0}>
        <div className={styles.menos}>
          <button
            type="button"
            aria-label={`Quitar uno de ${titulo(elegido)}`}
            onClick={() => pedido.cambiar(elegido, cantidad - 1)}
          >
            −
          </button>
          <span aria-live="polite">
            {/* Mientras se cierra sigue el 1, para que no se vea un 0. */}
            <span key={cantidad} className="salto">
              {cantidad || 1}
            </span>
          </span>
        </div>
      </div>
      <button
        type="button"
        className={cantidad > 0 || corta ? styles.sumar : `${styles.sumar} ${styles.ancho}`}
        aria-label={`Agregar ${titulo(elegido)}`}
        disabled={cantidad >= CANTIDAD_MAXIMA}
        onClick={() => pedido.cambiar(elegido, cantidad + 1)}
      >
        {corta ? (
          "+"
        ) : (
          <>
            <span className="pliegue" data-abierto={cantidad === 0}>
              <span>Agregar</span>
            </span>
            <span className="pliegue" data-abierto={cantidad > 0}>
              <span>+</span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
