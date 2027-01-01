import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Desplegable } from "@/app/animaciones";
import { Marco } from "@/app/marco";
import { formatearFecha, hoy, sumarMes } from "@/fechas";
import { ElegirColores } from "../panel/elegir-colores";
import styles from "../panel/panel.module.css";
import { guardarMisColores } from "./acciones";
import { exigirDueno } from "./dueno";
import { CrearEnlace } from "./enlace";
import { AltaLocal, BajaLocal, EliminarLocal, Pago, ReactivarLocal } from "./formularios";

export const metadata: Metadata = { title: "Panel de Menuzo", robots: { index: false } };

type Local = {
  id: string;
  ruta: string;
  nombre: string;
  activo: boolean;
  pagado_hasta: string | null;
  email: string | null;
};

export default async function Admin() {
  const { supabase, dueno, conCodigo } = await exigirDueno();
  if (!conCodigo) redirect("/admin/codigo");

  const { data: locales, error } = await supabase.functions.invoke<Local[]>("accesos", {
    body: { accion: "listar" },
  });
  if (error || !locales) throw error;

  const fechaDeHoy = hoy();
  const activos = locales.filter((local) => local.activo);
  const deBaja = locales.filter((local) => !local.activo);

  return (
    <Marco conSesion colores={dueno}>
      <main className={styles.pagina}>
        <h1>Panel de Menuzo</h1>
        <p>Los locales, sus pagos y sus accesos. Solo lo ves vos.</p>

        <div className={styles.columnas}>
          <div>
            <section className={styles.categoria}>
              <h2>Locales</h2>
              {activos.length === 0 && <p>No hay locales activos.</p>}
              <ul>
                {activos.map((local) => (
                  <FilaLocal key={local.id} local={local} hoy={fechaDeHoy} />
                ))}
              </ul>
            </section>

            {deBaja.length > 0 && (
              <section className={styles.categoria}>
                <h2>Dados de baja</h2>
                <p>Su menú no se ve y no pueden usar su panel. Sus datos siguen guardados.</p>
                <ul>
                  {deBaja.map((local) => (
                    <FilaLocal key={local.id} local={local} hoy={fechaDeHoy}>
                      <div className={styles.estado}>
                        <ReactivarLocal local_id={local.id} />
                        <EliminarLocal local_id={local.id} nombre={local.nombre} />
                      </div>
                    </FilaLocal>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <section className={`${styles.categoria} ${styles.tarjeta}`}>
            <h2>Dar de alta un local nuevo</h2>
            <AltaLocal
              locales={locales.map(({ id, ruta, nombre, activo }) => ({ id, ruta, nombre, activo }))}
            />
          </section>
        </div>

        <div className={`${styles.desplegable} ${styles.colores}`}>
          <Desplegable>
            <summary>
              <strong>Colores de tu panel</strong>
              <span>Solo cambian lo que ves vos</span>
            </summary>
            <ElegirColores local={dueno} accion={guardarMisColores}>
              Listo, tu panel ya tiene estos colores.
            </ElegirColores>
          </Desplegable>
        </div>
      </main>
    </Marco>
  );
}

type PropsFila = { local: Local; hoy: string; children?: ReactNode };

/** Lo que va adentro queda a la vista aunque el local esté cerrado. */
function FilaLocal({ local, hoy, children }: PropsFila) {
  return (
    <li className={styles.desplegable}>
      <Desplegable>
        <summary>
          <strong>{local.nombre}</strong>
          <EstadoPago local={local} hoy={hoy} />
        </summary>
        <DetalleLocal local={local} hoy={hoy} />
      </Desplegable>
      {children}
    </li>
  );
}

function EstadoPago({ local, hoy }: { local: Local; hoy: string }) {
  if (!local.pagado_hasta) return <span>Sin pagos anotados</span>;
  const fecha = formatearFecha(local.pagado_hasta);
  // El día de la fecha todavía está pago.
  return local.pagado_hasta < hoy ? (
    <span className={styles.vencido}>Venció el {fecha}</span>
  ) : (
    <span>Pagado hasta el {fecha}</span>
  );
}

function DetalleLocal({ local, hoy }: { local: Local; hoy: string }) {
  const { id, ruta, nombre, activo, pagado_hasta, email } = local;
  // Si pagó por adelantado, el mes nuevo se suma al final de lo que ya tenía.
  const desde = pagado_hasta && pagado_hasta > hoy ? pagado_hasta : hoy;

  return (
    <>
      {activo && (
        <p>
          <Link href={`/n/${ruta}`} className={styles.volver}>
            Ver su menú
          </Link>
        </p>
      )}
      <h3>Pago</h3>
      <Pago local_id={id} pagado_hasta={pagado_hasta} proximo={sumarMes(desde)} />
      <h3>Acceso</h3>
      <p>
        {email
          ? `Entra con ${email}. Si olvidó su contraseña, mandale un enlace nuevo.`
          : "Todavía no tiene usuario. Creale un enlace para que elija su contraseña."}
      </p>
      <CrearEnlace local={local} />
      {activo && (
        <div className={styles.estado}>
          <BajaLocal local_id={id} nombre={nombre} />
          <EliminarLocal local_id={id} nombre={nombre} />
        </div>
      )}
    </>
  );
}
