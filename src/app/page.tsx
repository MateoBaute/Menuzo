import Image from "next/image";
import Link from "next/link";
import { listarLocales } from "@/menu";
import styles from "./inicio.module.css";
import { Insignia, Marco } from "./marco";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const locales = await listarLocales();

  return (
    <Marco accion={<Link href="/panel">Entrar al panel</Link>}>
      <main className={styles.pagina}>
        <h1>¿Qué vas a comer hoy?</h1>
        <p>Elegí un local para ver su menú.</p>
        <ul>
          {locales.map((local) => (
            <li key={local.ruta}>
              <Link href={`/n/${local.ruta}`}>
                {local.foto ? (
                  <Image
                    src={local.foto}
                    alt=""
                    width={800}
                    height={800}
                    sizes="(min-width: 720px) 400px, 92vw"
                  />
                ) : (
                  <div className={styles.sinFoto} style={{ background: local.color_principal }}>
                    <Insignia local={{ ...local, logo: null }} lado={160} />
                  </div>
                )}
                <div>
                  <h2>{local.nombre}</h2>
                  {local.descripcion && <p>{local.descripcion}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </Marco>
  );
}
