"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { formatearFecha } from "@/fechas";
import styles from "../panel/panel.module.css";
import { cambiarEstado, crearLocal, eliminarLocal, type Estado, guardarPago } from "./acciones";

/** "Café Ñandú" pasa a "cafe-nandu". */
function armarRuta(nombre: string) {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type LocalCargado = { id: string; ruta: string; nombre: string; activo: boolean };

export function AltaLocal({ locales }: { locales: LocalCargado[] }) {
  const [nombre, setNombre] = useState("");
  // Mientras no se escriba a mano, la dirección se arma sola con el nombre.
  const [ruta, setRuta] = useState<string | null>(null);
  const [estado, enviar, enviando] = useActionState(async (anterior: Estado, datos: FormData) => {
    const resultado = await crearLocal(anterior, datos);
    if (resultado?.listo) {
      setNombre("");
      setRuta(null);
    }
    return resultado;
  }, null);

  const direccion = ruta ?? armarRuta(nombre);
  const cargado = locales.find((local) => local.ruta === direccion);

  return (
    <>
      <form
        className={styles.formulario}
        onSubmit={(evento) => {
          evento.preventDefault();
          const datos = new FormData(evento.currentTarget);
          startTransition(() => enviar(datos));
        }}
      >
        <label>
          Nombre
          <input
            name="nombre"
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            maxLength={80}
            required
          />
        </label>
        <label>
          Dirección del menú
          <input
            name="ruta"
            value={direccion}
            onChange={(evento) => setRuta(evento.target.value)}
            autoCapitalize="none"
            maxLength={60}
            required
          />
        </label>
        <p className={styles.nota}>Se abre en /n/{direccion || "mi-local"}</p>
        {!cargado && <Aviso estado={estado} />}
        {!cargado && (
          <button disabled={enviando}>{enviando ? "Guardando…" : "Dar de alta"}</button>
        )}
      </form>
      {cargado && (
        <div role="status" className={styles.cargado}>
          {cargado.activo ? (
            <p>{cargado.nombre} ya está dado de alta con esa dirección. Lo ves en la lista de arriba.</p>
          ) : (
            <>
              <p>{cargado.nombre} está dado de baja. Al volver a darlo de alta recupera todos sus datos.</p>
              <ReactivarLocal local_id={cargado.id} />
            </>
          )}
        </div>
      )}
    </>
  );
}

type PropsPago = { local_id: string; pagado_hasta: string | null; proximo: string };

export function Pago({ local_id, pagado_hasta, proximo }: PropsPago) {
  const formulario = useRef<HTMLFormElement>(null);
  const [estado, enviar, enviando] = useActionState(guardarPago.bind(null, local_id), null);

  return (
    <form
      ref={formulario}
      className={styles.formulario}
      onSubmit={(evento) => {
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <label>
        Pagado hasta
        {/* La clave hace que el campo muestre la fecha nueva después de guardar. */}
        <input key={pagado_hasta} name="pagado_hasta" type="date" defaultValue={pagado_hasta ?? ""} />
      </label>
      <Aviso estado={estado} />
      <div className={styles.acciones}>
        <button className={styles.secundario} disabled={enviando}>
          Guardar fecha
        </button>
        <button
          type="button"
          className={styles.secundario}
          disabled={enviando}
          onClick={() => {
            const datos = new FormData();
            datos.set("pagado_hasta", proximo);
            startTransition(() => enviar(datos));
          }}
        >
          Marcar pagado hasta el {formatearFecha(proximo)}
        </button>
      </div>
    </form>
  );
}

type PropsLocal = { local_id: string; nombre: string };

export function BajaLocal({ local_id, nombre }: PropsLocal) {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, enviar, enviando] = useActionState(cambiarEstado.bind(null, local_id, false), null);

  if (!confirmando) {
    return (
      <button type="button" className={styles.peligro} onClick={() => setConfirmando(true)}>
        Dar de baja
      </button>
    );
  }
  return (
    <form action={enviar} className={styles.confirmar}>
      <p>
        ¿Dar de baja {nombre}? Se oculta su menú y no puede usar su panel. No se borra nada y lo podés
        reactivar cuando quieras.
      </p>
      <Aviso estado={estado} />
      <button className={styles.peligro} disabled={enviando}>
        {enviando ? "Guardando…" : "Sí, dar de baja"}
      </button>
      <button
        type="button"
        className={styles.secundario}
        disabled={enviando}
        autoFocus
        onClick={() => setConfirmando(false)}
      >
        No, dejarlo
      </button>
    </form>
  );
}

export function EliminarLocal({ local_id, nombre }: PropsLocal) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" className={styles.peligro} onClick={() => setAbierta(true)}>
        Eliminar local
      </button>
      {abierta && (
        <VentanaEliminar local_id={local_id} nombre={nombre} alCerrar={() => setAbierta(false)} />
      )}
    </>
  );
}

/** Se abre encima de la página. Se cierra con Cancelar, con Escape o tocando afuera. */
function VentanaEliminar({ local_id, nombre, alCerrar }: PropsLocal & { alCerrar: () => void }) {
  const ventana = useRef<HTMLDialogElement>(null);
  const titulo = useId();
  const detalle = useId();
  const [estado, enviar, enviando] = useActionState(eliminarLocal.bind(null, local_id), null);

  useEffect(() => {
    if (!ventana.current?.open) ventana.current?.showModal();
  }, []);

  const cerrar = () => {
    if (!enviando) ventana.current?.close();
  };

  return (
    <dialog
      ref={ventana}
      className={styles.ventana}
      aria-labelledby={titulo}
      aria-describedby={detalle}
      onClose={alCerrar}
      onCancel={(evento) => {
        if (enviando) evento.preventDefault();
      }}
      onClick={(evento) => {
        // El formulario ocupa toda la ventana: si el toque no cayó en él, fue afuera.
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <form action={enviar}>
        <h2 id={titulo}>¿Estás seguro que quieres eliminar este local?</h2>
        <p id={detalle}>
          Se borran para siempre <strong>{nombre}</strong>, su menú, sus productos, sus fotos y su
          usuario. No se puede deshacer.
        </p>
        <Aviso estado={estado} />
        <div className={styles.botones}>
          <button type="button" disabled={enviando} autoFocus onClick={cerrar}>
            Cancelar
          </button>
          <button className={styles.eliminar} disabled={enviando}>
            {enviando ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ReactivarLocal({ local_id }: { local_id: string }) {
  const [estado, enviar, enviando] = useActionState(cambiarEstado.bind(null, local_id, true), null);
  return (
    <form action={enviar} className={styles.confirmar}>
      <Aviso estado={estado} />
      <button className={styles.secundario} disabled={enviando}>
        {enviando ? "Guardando…" : "Volver a dar de alta"}
      </button>
    </form>
  );
}

function Aviso({ estado }: { estado: Estado }) {
  if (estado?.error) {
    return (
      <p role="alert" className={styles.error}>
        {estado.error}
      </p>
    );
  }
  return estado?.listo ? <p role="status">{estado.listo}</p> : null;
}
