"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Despliegue, Lista } from "@/app/animaciones";
import type { Opcion } from "@/menu";
import { CampoFoto } from "../foto";
import styles from "../panel.module.css";
import type { EstadoProducto } from "./acciones";

type Props = {
  accion: (anterior: EstadoProducto, datos: FormData) => Promise<EstadoProducto>;
  categorias: { id: string; nombre: string }[];
  producto?: {
    nombre: string;
    descripcion: string | null;
    categoria_id: string;
    precio: number | null;
    opciones: Opcion[] | null;
    foto: string;
  };
};

type Fila = { clave: number; nombre?: string; precio?: number };

export function FormularioProducto({ accion, categorias, producto }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const [varios, setVarios] = useState(Boolean(producto?.opciones));
  const [foto, setFoto] = useState<Blob | null>(null);
  const [filas, setFilas] = useState<Fila[]>(
    producto?.opciones?.map((opcion, clave) => ({ clave, ...opcion })) ?? [{ clave: 0 }],
  );

  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        // Enviarlo así conserva lo escrito si hay algo para corregir.
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        if (foto) datos.set("foto", foto, "foto.jpg");
        startTransition(() => enviar(datos));
      }}
    >
      <CampoFoto
        etiqueta={producto ? "Cambiar la foto (opcional)" : "Foto"}
        actual={producto?.foto}
        obligatoria={!producto}
        alElegir={setFoto}
      />
      <label>
        Nombre
        <input name="nombre" defaultValue={producto?.nombre} maxLength={80} required />
      </label>
      <label>
        Descripción (opcional)
        <textarea
          name="descripcion"
          defaultValue={producto?.descripcion ?? ""}
          maxLength={300}
          rows={3}
        />
      </label>
      <label>
        Categoría
        <select name="categoria" defaultValue={producto?.categoria_id} required>
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>
              {categoria.nombre}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend>Precio</legend>
        <div className={styles.tipos}>
          <label>
            <input
              type="radio"
              name="tipo"
              value="unico"
              checked={!varios}
              onChange={() => setVarios(false)}
            />
            Un solo precio
          </label>
          <label>
            <input
              type="radio"
              name="tipo"
              value="varios"
              checked={varios}
              onChange={() => setVarios(true)}
            />
            Según tamaño o cantidad
          </label>
        </div>
        <div>
          <Despliegue abierto={varios}>
            <Lista>
              {filas.map((fila, i) => (
                <div key={fila.clave} className={styles.opcion}>
                  <input
                    name="opcionNombre"
                    aria-label={`Nombre de la opción ${i + 1}`}
                    placeholder="Grande"
                    defaultValue={fila.nombre}
                    maxLength={60}
                    required
                  />
                  <CampoPrecio
                    name="opcionPrecio"
                    etiqueta={`Precio de la opción ${i + 1}`}
                    valor={fila.precio}
                  />
                  <button
                    type="button"
                    className={styles.secundario}
                    aria-label={`Quitar la opción ${i + 1}`}
                    disabled={filas.length === 1}
                    onClick={() => setFilas(filas.filter(({ clave }) => clave !== fila.clave))}
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </Lista>
            <button
              type="button"
              className={styles.secundario}
              onClick={() =>
                setFilas([...filas, { clave: Math.max(...filas.map((f) => f.clave)) + 1 }])
              }
            >
              Agregar otra opción
            </button>
          </Despliegue>
          <Despliegue abierto={!varios}>
            <CampoPrecio name="precio" etiqueta="Precio" valor={producto?.precio ?? undefined} />
          </Despliegue>
        </div>
      </fieldset>

      {estado && (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      )}
      <button disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
      <Link
        href={producto ? `/panel?abierta=${producto.categoria_id}` : "/panel"}
        className={styles.enlace}
      >
        Cancelar
      </Link>
    </form>
  );
}

function CampoPrecio(props: { name: string; etiqueta: string; valor?: number }) {
  return (
    <input
      name={props.name}
      type="number"
      inputMode="decimal"
      min="0"
      max="99999999.99"
      step="0.01"
      aria-label={props.etiqueta}
      placeholder="$"
      defaultValue={props.valor}
      required
    />
  );
}
