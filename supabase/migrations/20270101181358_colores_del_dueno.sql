-- Quien maneja Menuzo elige los colores de su panel, con los mismos valores de inicio que los locales.
alter table public.duenos
  add column color_principal text not null default '#c9291a' check (color_principal ~ '^#[0-9a-fA-F]{6}$'),
  add column color_acento text not null default '#ffc93c' check (color_acento ~ '^#[0-9a-fA-F]{6}$');

grant update (color_principal, color_acento) on public.duenos to authenticated;

-- aal2: como el resto de su panel, pide haber escrito el código del celular.
create policy "El dueño cambia los colores de su panel" on public.duenos
  for update to authenticated
  using (usuario_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (usuario_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');
