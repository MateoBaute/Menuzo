-- Quiénes manejan Menuzo. Pueden crear los enlaces con los que cada local elige su
-- contraseña. Se agregan solo desde Supabase.
create table public.duenos (
  usuario_id uuid primary key references auth.users (id) on delete cascade
);

revoke all on public.duenos from anon, authenticated;
grant all on public.duenos to service_role;
grant select on public.duenos to authenticated;

alter table public.duenos enable row level security;

create policy "Cada usuario ve si es dueño" on public.duenos
  for select to authenticated using (usuario_id = (select auth.uid()));
