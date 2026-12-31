-- Teléfonos que cada local demostró que son suyos: manda un código desde ese WhatsApp y
-- quien maneja Menuzo lo aprueba a mano. Hay una fila por pedido, aprobado o no.
create table public.verificaciones_telefono (
  local_id uuid primary key references public.locales (id) on delete cascade,
  telefono text not null,
  -- Sirve para reconocer de qué local es el mensaje. La prueba es el número que lo manda.
  codigo text not null default lpad(floor(random() * 1000000)::text, 6, '0'),
  pedido_en timestamptz not null default now(),
  verificado_en timestamptz
);

-- El número al que los locales mandan el código.
alter table public.duenos add column whatsapp text;

-- Si quien hace el pedido maneja Menuzo y además escribió el código de su celular (aal2).
create function public.es_dueno() returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
    and exists (select 1 from public.duenos where usuario_id = (select auth.uid()))
$$;

-- El teléfono sale del local, no de quien llama: así se verifica el que recibe los pedidos.
create function public.pedir_verificacion_telefono() returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.verificaciones_telefono (local_id, telefono)
  select id, telefono from public.locales
  where id = (select public.mi_local()) and btrim(telefono) <> ''
  on conflict (local_id) do nothing
$$;

-- El administrador de un local no puede leer la tabla duenos, solo este número.
create function public.whatsapp_de_menuzo() returns text
language sql stable
security definer
set search_path = ''
as $$
  select whatsapp from public.duenos where whatsapp is not null order by usuario_id limit 1
$$;

-- Al cambiar el teléfono hay que verificar de nuevo. Los espacios y signos no cuentan.
create function public.olvidar_verificacion_telefono() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if regexp_replace(coalesce(old.telefono, ''), '\D', '', 'g')
    <> regexp_replace(coalesce(new.telefono, ''), '\D', '', 'g') then
    delete from public.verificaciones_telefono where local_id = new.id;
  end if;
  return null;
end
$$;

create trigger olvidar_verificacion_telefono
  after update of telefono on public.locales
  for each row execute function public.olvidar_verificacion_telefono();

revoke execute on function public.es_dueno(), public.pedir_verificacion_telefono(),
  public.whatsapp_de_menuzo() from public, anon;
revoke execute on function public.olvidar_verificacion_telefono() from public, anon, authenticated;
grant execute on function public.es_dueno(), public.pedir_verificacion_telefono(),
  public.whatsapp_de_menuzo() to authenticated;

revoke all on public.verificaciones_telefono from anon, authenticated;
grant all on public.verificaciones_telefono to service_role;
grant select, delete, update (verificado_en) on public.verificaciones_telefono to authenticated;
grant update (whatsapp) on public.duenos to authenticated;

alter table public.verificaciones_telefono enable row level security;

create policy "El local ve su verificación y el dueño todas" on public.verificaciones_telefono
  for select to authenticated
  using (local_id = (select public.mi_local()) or (select public.es_dueno()));
create policy "El dueño aprueba teléfonos" on public.verificaciones_telefono
  for update to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));
create policy "El dueño rechaza teléfonos" on public.verificaciones_telefono
  for delete to authenticated using ((select public.es_dueno()));

create policy "El dueño cambia su WhatsApp" on public.duenos
  for update to authenticated
  using (usuario_id = (select auth.uid()) and (select public.es_dueno()))
  with check (usuario_id = (select auth.uid()));
