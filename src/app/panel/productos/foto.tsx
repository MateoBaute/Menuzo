"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "../panel.module.css";

const LADO_MAXIMO = 1000;

type Props = { actual?: string; alElegir: (foto: Blob | null) => void };

/** Deja elegir una foto y la entrega achicada. Es obligatoria si el producto no tiene una. */
export function CampoFoto({ actual, alElegir }: Props) {
  const [previa, setPrevia] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (previa) return () => URL.revokeObjectURL(previa);
  }, [previa]);

  async function elegir(input: HTMLInputElement) {
    const archivo = input.files?.[0];
    let foto: Blob | null = null;
    let fallo = false;
    if (archivo) {
      // Mientras se achica, el formulario no se puede enviar sin la foto nueva.
      input.setCustomValidity("Esperá un momento, estamos preparando la foto.");
      try {
        foto = await achicar(archivo);
      } catch {
        fallo = true;
        input.value = "";
      }
      input.setCustomValidity("");
    }
    setError(fallo);
    setPrevia(foto && URL.createObjectURL(foto));
    alElegir(foto);
  }

  const mostrada = previa ?? actual;
  return (
    <div className={styles.foto}>
      <label>
        {actual ? "Cambiar la foto (opcional)" : "Foto"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={!actual}
          onChange={(evento) => elegir(evento.currentTarget)}
        />
      </label>
      {error && (
        <p role="alert" className={styles.error}>
          No pudimos abrir esa imagen. Probá con otra.
        </p>
      )}
      {mostrada && (
        <Image
          src={mostrada}
          alt="Foto del producto"
          width={220}
          height={220}
          unoptimized={Boolean(previa)}
        />
      )}
    </div>
  );
}

/** Pasa la imagen a JPEG con el lado más largo de hasta 1000 píxeles. */
async function achicar(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const dibujo = lienzo.getContext("2d")!;
  // Las partes transparentes quedarían negras en JPEG.
  dibujo.fillStyle = "#fff";
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height);
  dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob(
      (foto) => (foto ? resolver(foto) : rechazar(new Error("No se pudo convertir la imagen"))),
      "image/jpeg",
      0.82,
    ),
  );
}
