import { cafeNublado } from "./cafe-nublado";
import { hornoTomasa } from "./horno-tomasa";
import type { Local } from "./tipos";

/** La clave es la ruta del local: "horno-tomasa" se abre en /n/horno-tomasa. */
export const locales = new Map<string, Local>([
  ["horno-tomasa", hornoTomasa],
  ["cafe-nublado", cafeNublado],
]);
