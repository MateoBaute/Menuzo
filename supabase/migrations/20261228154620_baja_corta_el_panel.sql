-- Un local dado de baja (activo = false) tampoco puede usar su panel. Como todos los
-- permisos del administrador pasan por mi_local(), alcanza con que no lo devuelva.
-- Es "security definer" para poder leer locales sin pasar por sus reglas, que a su vez
-- usan esta función. Solo devuelve el local de quien la llama.
create or replace function public.mi_local() returns uuid
language sql stable
security definer
set search_path = ''
as $$
  select l.id
  from public.administradores a
  join public.locales l on l.id = a.local_id
  where a.usuario_id = (select auth.uid()) and l.activo
$$;
