import Link from "next/link";
import { listarLocales } from "@/menu";
import styles from "./inicio.module.css";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const locales = await listarLocales();

  return (
    <main className={styles.pagina}>
      <h1>Menuzo</h1>
      <p>Elegí un local para ver su menú.</p>
      <ul>
        {locales.map((local) => (
          <li key={local.ruta}>
            <Link href={`/n/${local.ruta}`} style={{ background: local.color_principal }}>
              <strong>{local.nombre}</strong>
              <span>{local.descripcion}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
