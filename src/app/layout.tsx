import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--fuente" });

export const metadata: Metadata = {
  title: "Menuzo",
  description: "Menús digitales para locales de comida.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}
