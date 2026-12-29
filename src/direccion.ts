// Servicio público y gratuito de direcciones de Uruguay: https://direcciones.ide.uy
const SERVICIO = "https://direcciones.ide.uy/api/v1/geocode/reverse";

/** Más lejos que esto, la puerta encontrada ya no es la de quien pide. */
const METROS_MAXIMOS = 100;

type Punto = { latitud: number; longitud: number };

type Puerta = {
  type: string;
  nomVia: string | null;
  portalNumber: number | null;
  letra: string | null;
  lat: number;
  lng: number;
};

/** Calle y número de la puerta más cercana, o null si no hay ninguna cerca. */
export async function buscarDireccion(punto: Punto) {
  const parametros = new URLSearchParams({
    latitud: String(punto.latitud),
    longitud: String(punto.longitud),
    limit: "10",
  });
  const respuesta = await fetch(`${SERVICIO}?${parametros}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) throw new Error(`El servicio de direcciones respondió ${respuesta.status}`);
  const resultados: Puerta[] = await respuesta.json();

  const [cercana] = resultados
    // Las calles sin nombre figuran con un código, como "UYSO_SN_349".
    .filter((r) => r.type === "CALLEyPORTAL" && r.portalNumber && r.nomVia && !r.nomVia.includes("_"))
    .map((r) => ({ ...r, metros: distancia(punto, { latitud: r.lat, longitud: r.lng }) }))
    .filter(({ metros }) => metros <= METROS_MAXIMOS)
    .sort((a, b) => a.metros - b.metros);
  if (!cercana) return null;
  return `${conMayusculas(cercana.nomVia!)} ${cercana.portalNumber}${cercana.letra ?? ""}`;
}

/** Metros entre dos puntos cercanos. */
function distancia(a: Punto, b: Punto) {
  const metrosPorGrado = 111_320;
  const alto = (a.latitud - b.latitud) * metrosPorGrado;
  const ancho =
    (a.longitud - b.longitud) * metrosPorGrado * Math.cos((a.latitud * Math.PI) / 180);
  return Math.hypot(alto, ancho);
}

/** "TREINTA Y TRES" pasa a "Treinta y Tres". */
function conMayusculas(calle: string) {
  return calle
    .toLowerCase()
    .replace(/\p{L}+/gu, (palabra, posicion: number) =>
      posicion > 0 && /^(de|del|el|la|las|los|y)$/.test(palabra)
        ? palabra
        : palabra[0].toUpperCase() + palabra.slice(1),
    );
}
