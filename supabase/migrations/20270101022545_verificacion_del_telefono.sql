-- Teléfonos que cada local demostró que son suyos, con un código que Google manda por SMS.
-- Solo escribe la función verificar-telefono.
create table public.verificaciones_telefono (
  local_id uuid primary key references public.locales (id) on delete cascade,
  -- El número que se verificó, como +59899123456. Si el local carga otro, hay que verificar de nuevo.
  telefono text not null,
  -- Con esto y el código, Google dice si es correcto. El código no lo conoce Menuzo.
  sesion text not null,
  vence_en timestamptz not null,
  intentos integer not null default 0,
  verificado_en timestamptz
);

revoke all on public.verificaciones_telefono from anon, authenticated;
grant all on public.verificaciones_telefono to service_role;
grant select (telefono, vence_en, verificado_en) on public.verificaciones_telefono to authenticated;

alter table public.verificaciones_telefono enable row level security;

create policy "Cada local ve si verificó su teléfono" on public.verificaciones_telefono
  for select to authenticated using (local_id = (select public.mi_local()));

-- Cada SMS que se pidió a Google, para frenar los envíos antes de que cuesten plata.
create table public.envios_sms (
  id uuid primary key default gen_random_uuid(),
  -- Si se elimina el local, sus SMS siguen contando.
  local_id uuid references public.locales (id) on delete set null,
  enviado_en timestamptz not null default now()
);

create index on public.envios_sms (local_id);
create index on public.envios_sms (enviado_en);

revoke all on public.envios_sms from anon, authenticated;
grant all on public.envios_sms to service_role;
alter table public.envios_sms enable row level security;

-- Anota un SMS antes de mandarlo, o dice por qué no se puede. Google no cobra los primeros
-- 10 de cada día: con 10 cada 24 horas entre todos los locales nunca se paga.
create function public.reservar_sms(de_local uuid) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  reserva uuid;
begin
  -- De a uno por vez, para que varios pedidos juntos no pasen el tope.
  perform pg_advisory_xact_lock(hashtext('reservar_sms'));
  if exists (
    select 1 from public.envios_sms
    where local_id = de_local and enviado_en > clock_timestamp() - interval '1 minute'
  ) then
    return jsonb_build_object('motivo', 'espera');
  end if;
  if (
    select count(*) from public.envios_sms
    where local_id = de_local and enviado_en > clock_timestamp() - interval '24 hours'
  ) >= 3 then
    return jsonb_build_object('motivo', 'local');
  end if;
  if (
    select count(*) from public.envios_sms
    where enviado_en > clock_timestamp() - interval '24 hours'
  ) >= 10 then
    return jsonb_build_object('motivo', 'todos');
  end if;
  insert into public.envios_sms (local_id, enviado_en)
  values (de_local, clock_timestamp()) returning id into reserva;
  return jsonb_build_object('reserva', reserva);
end
$$;

revoke execute on function public.reservar_sms(uuid) from public, anon, authenticated;
grant execute on function public.reservar_sms(uuid) to service_role;
