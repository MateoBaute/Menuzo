/**
 * Pone el tema elegido o, si no eligió, el del dispositivo. También va escrita dentro de un
 * <script> en layout.tsx, así que no puede usar nada de afuera.
 */
export function ponerTema() {
  const sistema = window.matchMedia("(prefers-color-scheme: dark)");
  const poner = () => {
    let tema: string | null = null;
    try {
      tema = localStorage.getItem("tema");
    } catch {
      // Sin acceso al almacenamiento, vale el del dispositivo.
    }
    document.documentElement.dataset.tema = tema ?? (sistema.matches ? "oscuro" : "claro");
  };
  poner();
  sistema.addEventListener("change", poner);
}
