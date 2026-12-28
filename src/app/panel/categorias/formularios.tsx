"use client";

import { startTransition, useActionState, useRef } from "react";
import styles from "../panel.module.css";
import {
  agregarCategoria,
  borrarCategoria,
  editarCategoria,
  type EstadoCategoria,
} from "./acciones";

type Categoria = { id: string; nombre: string; descripcion: string | null };

export function AgregarCategoria() {
  return <Formulario accion={agregarCategoria} boton="Agregar categoría" vaciarAlGuardar />;
}

export function EditarCategoria({ categoria }: { categoria: Categoria }) {
  return (
    <Formulario
      accion={editarCategoria.bind(null, categoria.id)}
      categoria={categoria}
      boton="Guardar"
    />
  );
}

export function BorrarCategoria({ categoria }: { categoria: Categoria }) {
  const [estado, borrar, borrando] = useActionState(
    borrarCategoria.bind(null, categoria.id),
    null,
  );
  return (
    <form action={borrar}>
      <button className={styles.peligro} disabled={borrando}>
        {borrando ? "Borrando…" : "Borrar categoría"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

function Formulario(props: {
  accion: (anterior: EstadoCategoria, datos: FormData) => Promise<EstadoCategoria>;
  categoria?: Categoria;
  boton: string;
  vaciarAlGuardar?: boolean;
}) {
  const formulario = useRef<HTMLFormElement>(null);
  const [estado, enviar, enviando] = useActionState(
    async (anterior: EstadoCategoria, datos: FormData) => {
      const resultado = await props.accion(anterior, datos);
      if (props.vaciarAlGuardar && resultado?.guardada) formulario.current?.reset();
      return resultado;
    },
    null,
  );

  return (
    <form
      ref={formulario}
      className={styles.formulario}
      onSubmit={(evento) => {
        // Enviarlo así conserva lo escrito si hay algo para corregir.
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <label>
        Nombre
        <input
          name="nombre"
          defaultValue={props.categoria?.nombre}
          placeholder="Postres"
          maxLength={60}
          required
        />
      </label>
      <label>
        Descripción (opcional)
        <input
          name="descripcion"
          defaultValue={props.categoria?.descripcion ?? ""}
          maxLength={150}
        />
      </label>
      <Aviso estado={estado} />
      <button disabled={enviando}>{enviando ? "Guardando…" : props.boton}</button>
    </form>
  );
}

function Aviso({ estado }: { estado: EstadoCategoria }) {
  if (estado?.error) {
    return (
      <p role="alert" className={styles.error}>
        {estado.error}
      </p>
    );
  }
  return <p role="status">{estado?.guardada && `Guardamos “${estado.guardada}”.`}</p>;
}
