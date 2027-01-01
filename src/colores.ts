/** Blanco o casi negro: el que mejor se lee sobre un color "#rrggbb". */
export function textoSobre(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Con esta luz, los dos contrastan lo mismo según la fórmula de WCAG.
  return luz > 0.19 ? "#191716" : "#ffffff";
}
