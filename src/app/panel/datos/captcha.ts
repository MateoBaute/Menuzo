type Captcha = {
  render(
    lugar: HTMLElement,
    opciones: {
      sitekey: string;
      size: "invisible";
      callback: (respuesta: string) => void;
      "error-callback": () => void;
    },
  ): number;
  execute(id: number): void;
};

declare global {
  interface Window {
    grecaptcha?: Captcha;
    captchaListo?: () => void;
  }
}

let carga: Promise<Captcha> | null = null;

function cargar() {
  carga ??= new Promise<Captcha>((listo, fallo) => {
    window.captchaListo = () => listo(window.grecaptcha!);
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js?render=explicit&hl=es-419&onload=captchaListo";
    script.onerror = () => {
      // Así se puede volver a intentar.
      carga = null;
      script.remove();
      fallo(new Error("No se pudo cargar el captcha."));
    };
    document.head.append(script);
  });
  return carga;
}

/**
 * Abre el captcha de Google, que casi siempre se resuelve solo. Si la persona cierra el
 * desafío no avisa nada, por eso no hay que dejar la pantalla esperando.
 */
export async function abrirCaptcha(
  lugar: HTMLElement,
  clave: string,
  alResolver: (respuesta: string) => void,
  alFallar: () => void,
) {
  const captcha = await cargar();
  // Cada respuesta sirve una sola vez, así que se arma uno nuevo.
  const caja = document.createElement("div");
  lugar.replaceChildren(caja);
  const id = captcha.render(caja, {
    sitekey: clave,
    size: "invisible",
    callback: alResolver,
    "error-callback": alFallar,
  });
  captcha.execute(id);
}
