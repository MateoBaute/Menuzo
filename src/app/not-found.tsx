import styles from "./inicio.module.css";
import { Marco } from "./marco";

export default function NoEncontrado() {
  return (
    <Marco>
      <main className={styles.pagina}>
        <h1>No encontramos esta página</h1>
        <p>Revisá que la dirección esté bien escrita o pedile el enlace al local.</p>
      </main>
    </Marco>
  );
}
