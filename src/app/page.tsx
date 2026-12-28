import Link from "next/link";
import { locales } from "@/locales";
import styles from "./inicio.module.css";

export default function Inicio() {
  return (
    <main className={styles.pagina}>
      <h1>Menuzo</h1>
      <p>Elegí un local para ver su menú.</p>
      <ul>
        {[...locales].map(([ruta, local]) => (
          <li key={ruta}>
            <Link href={`/n/${ruta}`} style={{ background: local.colores.principal }}>
              <strong>{local.nombre}</strong>
              <span>{local.descripcion}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
