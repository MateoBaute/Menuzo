"use client";

import {
  Children,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";

const TIEMPO = { duration: 280, easing: "cubic-bezier(0.22, 0.8, 0.2, 1)" };

/** Si la persona pidió menos movimiento en su dispositivo. */
export const conCalma = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Empieza una animación. Con "forwards", al terminar queda en el último paso. */
function animar(elemento: Element, pasos: Keyframe[], fill: FillMode = "none") {
  return elemento.animate(pasos, { ...TIEMPO, duration: conCalma() ? 0 : TIEMPO.duration, fill });
}

/** Espera a que termine y dice si llegó al final: otra puede haberla cortado antes. */
const llego = ({ finished }: Animation) =>
  finished.then(
    () => true,
    () => false,
  );

/** La animación del alto que tiene en curso cada elemento, para poder cortarla. */
const enCurso = new WeakMap<Element, Animation>();

/** Lleva el alto de un elemento hasta el que tiene que tener, o hasta desaparecer. */
async function plegar(elemento: HTMLElement, abrir: boolean) {
  const cerrado: Keyframe = {
    height: "0px",
    marginTop: "0px",
    marginBottom: "0px",
    paddingTop: "0px",
    paddingBottom: "0px",
    opacity: 0,
  };
  const anterior = enCurso.get(elemento);
  const ahora = getComputedStyle(elemento);
  // Si se lo toca a mitad de camino, sigue desde donde está y no desde una punta.
  const actual = Object.fromEntries(
    Object.keys(cerrado).map((propiedad) => [propiedad, ahora[propiedad as "height"]]),
  );
  anterior?.cancel();
  const abierto = Object.fromEntries(
    Object.keys(cerrado).map((propiedad) => [propiedad, ahora[propiedad as "height"]]),
  );
  const desde = anterior || !abrir ? actual : cerrado;
  const hasta = abrir ? abierto : cerrado;
  const animacion = animar(
    elemento,
    [
      { ...desde, overflow: "hidden" },
      { ...hasta, overflow: "hidden" },
    ],
    // Al cerrar queda en cero hasta que React lo saca.
    abrir ? "none" : "forwards",
  );
  enCurso.set(elemento, animacion);
  const termino = await llego(animacion);
  if (termino && abrir) enCurso.delete(elemento);
  return termino;
}

type PropsDespliegue = Omit<ComponentProps<"div">, "ref"> & {
  como?: "div" | "li";
  abierto: boolean;
  /** Animarlo también al aparecer por primera vez. */
  entra?: boolean;
  alCerrar?: () => void;
};

/**
 * Muestra u oculta algo empujando de a poco lo de abajo. Reemplaza a `{abierto && <div>…</div>}`:
 * ahí React lo saca al instante, y acá espera a que termine de cerrarse.
 */
export function Despliegue({
  como = "div",
  abierto,
  entra = false,
  alCerrar,
  children,
  ...resto
}: PropsDespliegue) {
  // Las dos etiquetas aceptan lo mismo; así TypeScript no tiene que distinguirlas.
  const Etiqueta = como as "div";
  const caja = useRef<HTMLDivElement>(null);
  const [montado, setMontado] = useState(abierto);
  const estaba = useRef(entra ? false : abierto);
  // Mientras se cierra, se sigue viendo lo último que tuvo.
  const ultimo = useRef(children);

  useLayoutEffect(() => {
    if (abierto) ultimo.current = children;
  });

  useLayoutEffect(() => {
    if (estaba.current === abierto) return;
    estaba.current = abierto;
    if (abierto) setMontado(true);
    if (!caja.current) return;
    plegar(caja.current, abierto).then((termino) => {
      if (!termino || abierto) return;
      setMontado(false);
      alCerrar?.();
    });
  }, [abierto]);

  if (!abierto && !montado) return null;
  return (
    <Etiqueta ref={caja} data-despliegue inert={!abierto} {...resto}>
      {abierto ? children : ultimo.current}
    </Etiqueta>
  );
}

type Item = ReactElement<ComponentProps<"div">, "div" | "li">;

/** Una lista en la que lo que se agrega se abre y lo que se saca se cierra. Cada hijo necesita su key. */
export function Lista({ children }: { children: ReactNode }) {
  const actuales = Children.toArray(children) as Item[];
  const vistos = useRef(actuales);
  const montada = useRef(false);
  const [, redibujar] = useReducer((n: number) => n + 1, 0);

  const claves = new Set(actuales.map(({ key }) => key));
  const todos = [...actuales];
  // Los que ya no están siguen en su lugar hasta terminar de cerrarse.
  vistos.current.forEach((item, i) => {
    if (!claves.has(item.key)) todos.splice(i, 0, item);
  });

  useLayoutEffect(() => {
    vistos.current = todos;
    montada.current = true;
  });

  return todos.map(({ key, type, props: { ref: _, ...props } }) => (
    <Despliegue
      key={key}
      como={type}
      {...props}
      abierto={claves.has(key)}
      entra={montada.current}
      alCerrar={() => {
        vistos.current = vistos.current.filter((item) => item.key !== key);
        redibujar();
      }}
    />
  ));
}

/** Un <details> que se abre y se cierra de a poco. El primer hijo tiene que ser el <summary>. */
export function Desplegable({ children, ...resto }: Omit<ComponentProps<"details">, "ref">) {
  return (
    <details
      {...resto}
      onClick={async (evento) => {
        const detalle = evento.currentTarget;
        const resumen = (evento.target as Element).closest("summary");
        if (resumen?.parentElement !== detalle) return;
        evento.preventDefault();

        const abrir = !detalle.open || "cerrando" in detalle.dataset;
        const desde = detalle.offsetHeight;
        enCurso.get(detalle)?.cancel();
        // Para saber el alto final hay que ponerlo un instante como va a quedar.
        detalle.open = abrir;
        const hasta = detalle.offsetHeight;
        detalle.open = true;
        if (abrir) delete detalle.dataset.cerrando;
        else detalle.dataset.cerrando = "";

        const animacion = animar(
          detalle,
          [
            { height: `${desde}px`, overflow: "hidden" },
            { height: `${hasta}px`, overflow: "hidden" },
          ],
          "forwards",
        );
        enCurso.set(detalle, animacion);
        if (!(await llego(animacion))) return;
        detalle.open = abrir;
        delete detalle.dataset.cerrando;
        // Suelta el alto fijo, así el contenido puede crecer.
        animacion.cancel();
        enCurso.delete(detalle);
      }}
    >
      {children}
    </details>
  );
}

/** Cierra una ventana después de su animación de salida. */
export async function cerrar(ventana: HTMLDialogElement | null) {
  if (!ventana?.open || "cerrando" in ventana.dataset) return;
  ventana.dataset.cerrando = "";
  await Promise.allSettled(ventana.getAnimations().map(({ finished }) => finished));
  ventana.close();
  delete ventana.dataset.cerrando;
}

type PropsVentana = ComponentProps<"dialog"> & {
  ref: RefObject<HTMLDialogElement | null>;
  /** Mientras algo está en curso no se puede cerrar. */
  trabada?: boolean;
};

/** Una ventana que se cierra con Escape o tocando afuera. Se abre con showModal(). */
export function Ventana({ trabada, children, ...resto }: PropsVentana) {
  return (
    <dialog
      {...resto}
      onCancel={(evento) => {
        // Sin esto, el navegador la saca al instante.
        evento.preventDefault();
        if (!trabada) cerrar(evento.currentTarget);
      }}
      // Tocar afuera la cierra: ahí el toque cae en el propio dialog y no en su contenido.
      onClick={(evento) => {
        if (evento.target === evento.currentTarget && !trabada) cerrar(evento.currentTarget);
      }}
    >
      {children}
    </dialog>
  );
}

/** Dónde estaba el marcador de cada grupo justo antes de que React lo sacara. */
const dejados = new Map<string, { caja: DOMRect; momento: number }>();

/**
 * El fondo de lo elegido. Va adentro del elemento elegido y, cuando pasa a otro, arranca desde
 * donde estaba el anterior. La técnica se llama FLIP: se mide antes y después, y se anima la diferencia.
 */
export function Marcador({ grupo }: { grupo: string }) {
  const marcador = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const elemento = marcador.current!;
    const dejado = dejados.get(grupo);
    dejados.delete(grupo);
    // Si pasó más tiempo, no viene de otro elegido sino de otra pantalla.
    if (dejado && performance.now() - dejado.momento < 200) {
      const antes = dejado.caja;
      const ahora = elemento.getBoundingClientRect();
      animar(elemento, [
        {
          left: `${antes.left - ahora.left}px`,
          top: `${antes.top - ahora.top}px`,
          width: `${antes.width}px`,
          height: `${antes.height}px`,
        },
        { left: "0px", top: "0px", width: `${ahora.width}px`, height: `${ahora.height}px` },
      ]);
    }
    return () => {
      dejados.set(grupo, { caja: elemento.getBoundingClientRect(), momento: performance.now() });
    };
  }, [grupo]);

  return <span ref={marcador} className="marcador" aria-hidden="true" />;
}
