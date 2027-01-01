import type { Metadata } from "next";
import { Fredoka, Nunito_Sans } from "next/font/google";
import { ponerTema } from "@/tema";
import "./globals.css";
import "./animaciones.css";

const fuente = Nunito_Sans({ subsets: ["latin"], variable: "--fuente" });
const titulos = Fredoka({ subsets: ["latin"], variable: "--fuente-titulos" });

export const metadata: Metadata = {
  title: "Menuzo",
  description: "Menús digitales para locales de comida.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={`${fuente.variable} ${titulos.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Corre antes de dibujar la página, para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: `(${ponerTema})()` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
