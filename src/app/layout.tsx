import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { ponerTema } from "@/tema";
import "./globals.css";

const fuente = Schibsted_Grotesk({ subsets: ["latin"], variable: "--fuente" });

export const metadata: Metadata = {
  title: "Menuzo",
  description: "Menús digitales para locales de comida.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={fuente.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Corre antes de dibujar la página, para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: `(${ponerTema})()` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
