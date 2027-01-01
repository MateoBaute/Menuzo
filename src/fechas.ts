// Las fechas van como en la base: "2027-01-31".

/** La fecha de hoy en Uruguay, sin importar dónde corra el servidor. */
export function hoy() {
  return diaEnUruguay(new Date());
}

function diaEnUruguay(momento: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Montevideo" }).format(momento);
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

/** Día y hora en Uruguay de un momento guardado en la base: "Hoy, 21:05" o "31/12/2026, 21:05". */
export function formatearMomento(momento: string) {
  const cuando = new Date(momento);
  const fecha = diaEnUruguay(cuando);
  const hora = new Intl.DateTimeFormat("es-UY", {
    timeZone: "America/Montevideo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(cuando);
  return `${fecha === hoy() ? "Hoy" : formatearFecha(fecha)}, ${hora}`;
}
