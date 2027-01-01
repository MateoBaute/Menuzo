-- Copia de cada pedido que un cliente manda por WhatsApp, para verla en el panel del local.
-- El cliente no tiene usuario: solo puede crear pedidos, y solo con crear_pedido(). Como
-- llevan direcciones, nadie más que el administrador del local los lee.
create table public.pedidos (
  id uuid primary key,
  local_id uuid not null references public.locales (id) on delete cascade,
  creado_en timestamptz not null default now(),
  entrega text not null check (entrega in ('retiro', 'delivery')),
  direccion text check (char_length(direccion) between 1 and 200),
  aclaracion text check (char_length(aclaracion) between 1 and 300),
  -- Nombres y precios del momento, para que no cambien si después se edita el menú:
  -- [{ "nombre": "Muzzarella", "opcion": "Grande", "precio": 710, "cantidad": 2 }]
  lineas jsonb not null,
  total numeric(12, 2) not null,
  check ((entrega = 'delivery') = (direccion is not null))
);

create index on public.pedidos (local_id, creado_en desc);

revoke all on public.pedidos from anon, authenticated;
grant all on public.pedidos to service_role;
grant select on public.pedidos to authenticated;

alter table public.pedidos enable row level security;

create policy "El administrador ve los pedidos de su local" on public.pedidos
  for select to authenticated using (local_id = (select public.mi_local()));

-- Del cliente solo se aceptan qué productos y cuántos: los nombres y los precios salen del menú.
-- El id lo elige su navegador, así el mismo pedido mandado dos veces queda una sola vez.
-- p_lineas: [{ "producto": "<id>", "opcion": "Grande" o null, "cantidad": 2 }]
create function public.crear_pedido(
  p_id uuid,
  p_local uuid,
  p_lineas jsonb,
  p_entrega text,
  p_direccion text default null,
  p_aclaracion text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lineas jsonb;
  v_total numeric;
  v_validas boolean;
begin
  if not exists (select from public.locales where id = p_local and activo) then
    raise exception 'El local no existe o está dado de baja';
  end if;
  if jsonb_typeof(p_lineas) is distinct from 'array'
    or jsonb_array_length(p_lineas) not between 1 and 100 then
    raise exception 'El pedido no tiene una lista de productos válida';
  end if;

  -- Frena a quien quiera llenar la base. De a un pedido por local, para que la cuenta sea exacta.
  perform pg_advisory_xact_lock(hashtextextended(p_local::text, 0));
  if (select count(*) filter (where creado_en > now() - interval '1 minute') >= 20 or count(*) >= 500
      from public.pedidos
      where local_id = p_local and creado_en > now() - interval '1 day') then
    raise exception 'El local recibió demasiados pedidos seguidos';
  end if;

  select
    jsonb_agg(
      jsonb_build_object('nombre', nombre, 'opcion', opcion, 'precio', precio, 'cantidad', cantidad)
      order by posicion
    ),
    sum(precio * cantidad),
    bool_and(coalesce(precio is not null and cantidad between 1 and 99, false))
  into v_lineas, v_total, v_validas
  from (
    select
      posicion,
      p.nombre,
      linea ->> 'opcion' as opcion,
      (linea ->> 'cantidad')::integer as cantidad,
      case
        when linea ->> 'opcion' is null then p.precio
        else (
          select (o ->> 'precio')::numeric from jsonb_array_elements(p.opciones) o
          where o ->> 'nombre' = linea ->> 'opcion' limit 1
        )
      end as precio
    from jsonb_array_elements(p_lineas) with ordinality as pedidas (linea, posicion)
    left join public.productos p
      on p.id = (linea ->> 'producto')::uuid and p.local_id = p_local
  ) as completas;

  if not v_validas then
    raise exception 'Algún producto ya no está en el menú o su cantidad no es válida';
  end if;

  insert into public.pedidos (id, local_id, entrega, direccion, aclaracion, lineas, total)
  values (
    p_id,
    p_local,
    p_entrega,
    case when p_entrega = 'delivery' then btrim(p_direccion) end,
    nullif(btrim(p_aclaracion), ''),
    v_lineas,
    v_total
  )
  on conflict (id) do nothing;
end
$$;

revoke execute on function public.crear_pedido(uuid, uuid, jsonb, text, text, text) from public;
grant execute on function public.crear_pedido(uuid, uuid, jsonb, text, text, text) to anon, authenticated;
