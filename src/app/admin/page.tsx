import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { formatearFecha, hoy, sumarMes } from "@/fechas";
import { salir } from "../panel/acciones";
import styles from "../panel/panel.module.css";
import { exigirDueno } from "./dueno";
import { CrearEnlace } from "./enlace";
import { AltaLocal, BajaLocal, EliminarLocal, Pago, ReactivarLocal } from "./formularios";
import { MiWhatsApp, QuitarVerificacion, TelefonoPendiente, type Verificacion } from "./telefonos";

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
  const { supabase, conCodigo } = await exigirDueno();
  if (!conCodigo) redirect("/admin/codigo");

  const [{ data: locales, error }, verificaciones, dueno] = await Promise.all([
    supabase.functions.invoke<Local[]>("accesos", { body: { accion: "listar" } }),
    supabase
      .from("verificaciones_telefono")
      .select("local_id, telefono, codigo, verificado_en")
      .order("pedido_en")
      .overrideTypes<Verificacion[], { merge: false }>(),
    supabase.from("duenos").select("whatsapp").maybeSingle(),
  ]);
  if (error || !locales) throw error;
  if (verificaciones.error) throw verificaciones.error;
  if (dueno.error) throw dueno.error;

  const fechaDeHoy = hoy();
  const activos = locales.filter((local) => local.activo);
  const deBaja = locales.filter((local) => !local.activo);
  const verificacionDe = (local: Local) =>
    verificaciones.data.find(({ local_id }) => local_id === local.id);
  const pendientes = activos.flatMap((local) => {
    const pedido = verificacionDe(local);
    return pedido && !pedido.verificado_en ? [{ nombre: local.nombre, pedido }] : [];
  });

  return (
    <main className={styles.pagina}>
      <h1>Panel de Menuzo</h1>
      <p>Los locales, sus pagos y sus accesos. Solo lo ves vos.</p>

      {pendientes.length > 0 && (
        <section className={styles.categoria}>
          <h2>Teléfonos para verificar</h2>
          <p>
            Abrí el chat de cada número. Si ahí está el mensaje con el mismo código, aprobalo. Si te
            llegó desde otro número, rechazalo.
          </p>
          <ul>
            {pendientes.map(({ nombre, pedido }) => (
              <TelefonoPendiente key={pedido.codigo} nombre={nombre} pedido={pedido} />
            ))}
          </ul>
        </section>
      )}

      <section className={styles.categoria}>
        <h2>Locales</h2>
        {activos.length === 0 && <p>No hay locales activos.</p>}
        <ul>
          {activos.map((local) => (
            <FilaLocal
              key={local.id}
              local={local}
              hoy={fechaDeHoy}
              verificacion={verificacionDe(local)}
            />
          ))}
        </ul>
      </section>

      {deBaja.length > 0 && (
        <section className={styles.categoria}>
          <h2>Dados de baja</h2>
          <p>Su menú no se ve y no pueden usar su panel. Sus datos siguen guardados.</p>
          <ul>
            {deBaja.map((local) => (
              <FilaLocal
                key={local.id}
                local={local}
                hoy={fechaDeHoy}
                verificacion={verificacionDe(local)}
              >
                <div className={styles.estado}>
                  <ReactivarLocal local_id={local.id} />
                  <EliminarLocal local_id={local.id} nombre={local.nombre} />
                </div>
              </FilaLocal>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.categoria}>
        <h2>Dar de alta un local nuevo</h2>
        <AltaLocal
          locales={locales.map(({ id, ruta, nombre, activo }) => ({ id, ruta, nombre, activo }))}
        />
      </section>

      <section className={styles.categoria}>
        <h2>Tu WhatsApp</h2>
        <p>
          {dueno.data?.whatsapp
            ? "A este número te mandan los locales el código para verificar su teléfono."
            : "Cargalo para que los locales puedan verificar su teléfono: acá te mandan el código."}
        </p>
        <MiWhatsApp whatsapp={dueno.data?.whatsapp ?? null} />
      </section>

      <form action={salir} className={styles.salir}>
        <button className={styles.secundario}>Salir</button>
      </form>
    </main>
  );
}

type PropsDetalle = { local: Local; hoy: string; verificacion?: Verificacion };
type PropsFila = PropsDetalle & { children?: ReactNode };

/** Lo que va adentro queda a la vista aunque el local esté cerrado. */
function FilaLocal({ local, hoy, verificacion, children }: PropsFila) {
  return (
    <li className={styles.desplegable}>
      <details>
        <summary>
          <strong>{local.nombre}</strong>
          <EstadoPago local={local} hoy={hoy} />
        </summary>
        <DetalleLocal local={local} hoy={hoy} verificacion={verificacion} />
      </details>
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

function DetalleLocal({ local, hoy, verificacion }: PropsDetalle) {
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
      <h3>WhatsApp</h3>
      {verificacion?.verificado_en ? (
        <>
          <p>
            {verificacion.telefono} <strong className={styles.verificado}>✓ Verificado</strong>
          </p>
          <QuitarVerificacion local_id={id} codigo={verificacion.codigo} />
        </>
      ) : (
        <p>{verificacion ? "Pidió verificarlo y falta que lo apruebes." : "Sin verificar."}</p>
      )}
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
