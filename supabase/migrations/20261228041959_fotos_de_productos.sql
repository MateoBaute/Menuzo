-- Fotos de los productos. Cualquiera las ve por su enlace, y cada administrador solo
-- sube y borra las de la carpeta de su local: fotos/<id del local>/<archivo>.jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/jpeg']);

create policy "El administrador ve los archivos de su local" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select public.mi_local())::text);
create policy "El administrador sube fotos de su local" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select public.mi_local())::text);
create policy "El administrador borra fotos de su local" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select public.mi_local())::text);
