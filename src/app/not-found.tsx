import styles from "./inicio.module.css";

export default function NoEncontrado() {
  return (
    <main className={styles.pagina}>
      <h1>No encontramos este menú</h1>
      <p>Revisá que la dirección esté bien escrita o pedile el enlace al local.</p>
    </main>
  );
}
