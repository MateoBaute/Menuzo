-- Mails que cada administrador demostró que son suyos, con un código que le llega ahí.
-- No sirve mirar "email_confirmed_at" de Supabase: se completa al usar el enlace que se
-- manda por WhatsApp, sin que haya llegado ningún mail.
-- Solo escribe la función verificar-mail.
create table public.verificaciones_mail (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  -- El mail que se verificó. Si el usuario pasa a tener otro, hay que verificar de nuevo.
  email text not null,
  codigo_hash text not null,
  enviado_en timestamptz not null,
  vence_en timestamptz not null,
  intentos integer not null default 0,
  -- Códigos mandados desde primer_envio, para limitar cuántos salen por día.
  envios integer not null default 1,
  primer_envio timestamptz not null,
  verificado_en timestamptz
);

revoke all on public.verificaciones_mail from anon, authenticated;
grant all on public.verificaciones_mail to service_role;
grant select (email, vence_en, verificado_en) on public.verificaciones_mail to authenticated;

alter table public.verificaciones_mail enable row level security;

create policy "Cada usuario ve si verificó su mail" on public.verificaciones_mail
  for select to authenticated using (usuario_id = (select auth.uid()));
