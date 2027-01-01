-- El administrador elige los colores del menú desde su panel. Las reglas de la tabla ya hacen
-- que solo alcance a su local.
grant update (color_principal, color_acento) on public.locales to authenticated;
