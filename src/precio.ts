const formato = new Intl.NumberFormat("es-UY", {
  maximumFractionDigits: 2,
  useGrouping: "always",
});

export function formatearPrecio(precio: number) {
  return `$ ${formato.format(precio)}`;
}
