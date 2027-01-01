import type { CSSProperties } from "react";

/** Los que se ofrecen en el panel. Cada local también puede elegir dos propios. */
export const COMBINACIONES = [
  { nombre: "Tomate", principal: "#c9291a", acento: "#ffc93c" },
  { nombre: "Mandarina", principal: "#b8470c", acento: "#ffd9a0" },
  { nombre: "Café", principal: "#6b3f22", acento: "#f2c48d" },
  { nombre: "Albahaca", principal: "#1f6b3a", acento: "#c6e26b" },
  { nombre: "Mar", principal: "#14507a", acento: "#8fd6f0" },
  { nombre: "Uva", principal: "#4b3a9b", acento: "#d3c1ff" },
  { nombre: "Ciruela", principal: "#6a2350", acento: "#ffb39c" },
  { nombre: "Carbón", principal: "#2b2b2b", acento: "#f0d9a8" },
];

export function esColor(texto: string) {
  return /^#[0-9a-f]{6}$/i.test(texto);
}

function canales(color: string) {
  return [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
}

/** Cuánta luz refleja un color, de 0 a 1, según la fórmula de WCAG. */
function luz(color: string) {
  const [r, g, b] = canales(color).map((valor) => {
    const canal = valor / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Blanco o casi negro: el que mejor se lee sobre un color "#rrggbb". */
export function textoSobre(color: string) {
  // Con esta luz, los dos contrastan lo mismo.
  return luz(color) > 0.19 ? "#191716" : "#ffffff";
}

/** Lo mismo que color-mix de CSS: "parte" va de 0 a 1 y es cuánto hay del primero. */
function mezclar(color: string, otro: string, parte: number) {
  const b = canales(otro);
  return `#${canales(color)
    .map((a, i) =>
      Math.round(a * parte + b[i] * (1 - parte))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** El color, corrido hacia "extremo" solo lo necesario para que no se pierda sobre el fondo. */
function distinguir(color: string, fondo: string, extremo: string, minimo: number) {
  for (let parte = 1; parte > 0; parte -= 0.05) {
    const corrido = mezclar(color, extremo, parte);
    const [menor, mayor] = [luz(corrido), luz(fondo)].sort((a, b) => a - b);
    if ((mayor + 0.05) / (menor + 0.05) >= minimo) return corrido;
  }
  return extremo;
}

/** El fondo de la página en cada tema. Son los mismos "--fondo" de src/app/colores.module.css. */
export function fondosDeColores(principal: string) {
  return {
    claro: mezclar(principal, "#ffffff", 0.13),
    oscuro: mezclar(principal, "#0e0a09", 0.16),
  };
}

/**
 * Las variables que usa src/app/colores.module.css. El principal tiñe el fondo en los dos temas.
 * En claro los botones van con el principal y el acento marca la categoría que se mira; en
 * oscuro es al revés, porque el acento resalta más.
 */
export function variablesDeColores(principal: string, acento: string) {
  const claro = "#ffffff";
  const fondo = fondosDeColores(principal);
  const superficieOscura = mezclar(principal, "#1d1615", 0.24);
  const colores = {
    "marca-claro": distinguir(principal, claro, "#000000", 1.4),
    "segundo-claro": distinguir(acento, fondo.claro, "#000000", 1.2),
    "marca-oscuro": distinguir(acento, superficieOscura, claro, 2),
    "segundo-oscuro": distinguir(principal, fondo.oscuro, claro, 1.4),
  };
  return Object.fromEntries([
    ["--principal", principal],
    ...Object.entries(colores).flatMap(([nombre, color]) => [
      [`--${nombre}`, color],
      [`--sobre-${nombre}`, textoSobre(color)],
    ]),
  ]) as CSSProperties;
}
