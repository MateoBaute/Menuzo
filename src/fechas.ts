// Las fechas van como en la base: "2027-01-31".

/** La fecha de hoy en Uruguay, sin importar dónde corra el servidor. */
export function hoy() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Montevideo" }).format(new Date());
}

/** El mismo día del mes siguiente, o el último si ese mes es más corto. */
export function sumarMes(fecha: string) {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  return new Date(Date.UTC(anio, mes, Math.min(dia, ultimoDia))).toISOString().slice(0, 10);
}

export function formatearFecha(fecha: string) {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return `${dia}/${mes}/${anio}`;
}
