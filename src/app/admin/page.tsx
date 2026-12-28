import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatearFecha, hoy, sumarMes } from "@/fechas";
import { crearSupabase } from "@/supabase";
import { salir } from "../panel/acciones";
import styles from "../panel/panel.module.css";
import { CrearEnlace } from "./enlace";
import { AltaLocal, BajaLocal, Pago, ReactivarLocal } from "./formularios";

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
  const supabase = await crearSupabase();
  const { data: sesion } = await supabase.auth.getClaims();
  if (!sesion) redirect("/panel/entrar");

  const { data: dueno } = await supabase.from("duenos").select("usuario_id").maybeSingle();
  if (!dueno) notFound();

  const { data: locales, error } = await supabase.functions.invoke<Local[]>("accesos", {
    body: { accion: "listar" },
  });
  if (error || !locales) throw error;

  const fechaDeHoy = hoy();

  return (
    <main className={styles.pagina}>
      <h1>Panel de Menuzo</h1>
      <p>Los locales, sus pagos y sus accesos. Solo lo ves vos.</p>

      <section className={styles.categoria}>
        <h2>Locales</h2>
        <ul>
          {locales.map((local) => (
            <li key={local.id} className={styles.desplegable}>
              <details>
                <summary>
                  <strong>{local.nombre}</strong>
                  <EstadoLocal local={local} hoy={fechaDeHoy} />
                </summary>
                <DetalleLocal local={local} hoy={fechaDeHoy} />
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.categoria}>
        <h2>Dar de alta un local</h2>
        <AltaLocal />
      </section>

      <form action={salir} className={styles.salir}>
        <button className={styles.secundario}>Salir</button>
      </form>
    </main>
  );
}

function EstadoLocal({ local, hoy }: { local: Local; hoy: string }) {
  if (!local.activo) return <span className={styles.vencido}>Dado de baja</span>;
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
      <h3>Estado</h3>
      {activo ? (
        <BajaLocal local_id={id} nombre={nombre} />
      ) : (
        <>
          <p>Está dado de baja: su menú no se ve y no puede usar su panel.</p>
          <ReactivarLocal local_id={id} />
        </>
      )}
    </>
  );
}
