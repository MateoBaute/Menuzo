import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { textoSobre } from "@/colores";
import { Marcador } from "./animaciones";
import styles from "./marco.module.css";
import { salir } from "./panel/acciones";
import { BotonTema } from "./tema";
import { Tinte } from "./tinte";

const APARTADOS = [
  { href: "/panel", nombre: "Productos" },
  { href: "/panel/pedidos", nombre: "Pedidos" },
  { href: "/panel/categorias", nombre: "Categorías" },
  { href: "/panel/datos", nombre: "Datos", resto: " del local" },
] as const;

type Props = {
  /** El apartado del panel del local en el que se está. Sin esto no se muestran los apartados. */
  apartado?: (typeof APARTADOS)[number]["href"];
  conSesion?: boolean;
  /** Para usar los colores de un local. Sin esto van los de Menuzo. */
  colores?: { color_principal: string; color_acento: string } | null;
  /** Va a la derecha, antes del botón del tema. */
  accion?: ReactNode;
  children: ReactNode;
};

/** La barra de arriba de todas las pantallas de Menuzo. El menú de cada local no la usa. */
export function Marco({ apartado, conSesion, colores, accion, children }: Props) {
  const pantalla = (
    <>
      <header className={styles.barra}>
        <div className={styles.fila}>
          <Link href={conSesion ? "/panel" : "/"} className={styles.marca}>
            Menuzo
          </Link>
          {apartado && (
            <nav className={styles.apartados} aria-label="Panel">
              {APARTADOS.map(({ href, nombre, ...otro }) => (
                <Link key={href} href={href} aria-current={href === apartado ? "true" : undefined}>
                  {href === apartado && <Marcador grupo="apartados" />}
                  {nombre}
                  {"resto" in otro && <span className={styles.resto}>{otro.resto}</span>}
                </Link>
              ))}
            </nav>
          )}
          <div className={styles.acciones}>
            {accion}
            <BotonTema />
            {conSesion && (
              <form action={salir}>
                <button className={styles.salir}>Salir</button>
              </form>
            )}
          </div>
        </div>
      </header>
      {children}
    </>
  );
  if (!colores) return pantalla;
  return (
    <Tinte local={colores} className={styles.delLocal}>
      {pantalla}
    </Tinte>
  );
}

type PropsInsignia = {
  local: { nombre: string; logo: string | null; color_principal: string };
  lado: number;
};

/** El logo del local o, si no cargó uno, su inicial sobre su color. */
export function Insignia({ local, lado }: PropsInsignia) {
  const { nombre, logo, color_principal } = local;
  if (logo) {
    return <Image className={styles.insignia} src={logo} alt="" width={lado} height={lado} />;
  }
  return (
    <span
      className={styles.insignia}
      aria-hidden="true"
      style={{
        width: lado,
        height: lado,
        background: color_principal,
        color: textoSobre(color_principal),
        fontSize: lado * 0.45,
      }}
    >
      {[...nombre.trim()][0]?.toUpperCase()}
    </span>
  );
}
