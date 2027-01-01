import type { ReactNode } from "react";
import { fondosDeColores, variablesDeColores } from "@/colores";
import temas from "./colores.module.css";

type Props = {
  local: { color_principal: string; color_acento: string };
  className: string;
  children: ReactNode;
};

/** Tiñe lo que tiene adentro, y el fondo de la página, con los colores del local. */
export function Tinte({ local, className, children }: Props) {
  const { color_principal, color_acento } = local;
  const { claro, oscuro } = fondosDeColores(color_principal);
  return (
    <div
      className={`${temas.menu} ${className}`}
      style={variablesDeColores(color_principal, color_acento)}
    >
      {/* Es lo que se ve en el iPhone al estirar la página más allá del borde. */}
      <style>
        {`:root, :root body { background: ${claro} } :root[data-tema="oscuro"], :root[data-tema="oscuro"] body { background: ${oscuro} }`}
      </style>
      {children}
    </div>
  );
}
