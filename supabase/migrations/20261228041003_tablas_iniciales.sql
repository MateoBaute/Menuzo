-- Tablas de Menuzo y permisos de cada tipo de usuario:
--   anon           cualquiera que mira un menú: solo lee los locales activos.
--   authenticated  el administrador de un local: solo ve y cambia el suyo.
--   service_role   Menuzo: crea locales y administradores, pausa menús y anota pagos.

create table public.locales (
  id uuid primary key default gen_random_uuid(),
  -- "horno-tomasa" se abre en /n/horno-tomasa.
  ruta text not null unique check (ruta ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null check (btrim(nombre) <> ''),
  descripcion text not null default '',
  direccion text not null default '',
  telefono text,
  logo text,
  -- [{ "dias": "Lunes a viernes", "horas": "8:00 a 20:00" }]
  horarios jsonb not null default '[]' check (jsonb_typeof(horarios) = 'array'),
  color_principal text not null default '#c9291a' check (color_principal ~ '^#[0-9a-fA-F]{6}$'),
  color_acento text not null default '#ffc93c' check (color_acento ~ '^#[0-9a-fA-F]{6}$'),
  ejemplo boolean not null default false,
  -- En false, el menú queda en pausa y deja de verse.
  activo boolean not null default true,
  pagado_hasta date
);

-- La clave es el usuario, así que cada usuario administra un solo local.
create table public.administradores (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  local_id uuid not null references public.locales (id) on delete cascade
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales (id) on delete cascade,
  nombre text not null check (btrim(nombre) <> ''),
  descripcion text,
  orden integer not null default 0,
  unique (id, local_id)
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales (id) on delete cascade,
  categoria_id uuid not null,
  nombre text not null check (btrim(nombre) <> ''),
  descripcion text,
  precio numeric(10, 2) check (precio >= 0),
  -- Para precios por tamaño o cantidad: [{ "nombre": "Grande", "precio": 710 }]
  opciones jsonb check (
    jsonb_typeof(opciones) = 'array'
    and opciones <> '[]'
    and not jsonb_path_exists(
      opciones,
      '$[*] ? (!exists(@.nombre ? (@.type() == "string" && @ != ""))
            || !exists(@.precio ? (@.type() == "number" && @ >= 0)))'
    )
  ),
  foto text not null check (btrim(foto) <> ''),
  agotado boolean not null default false,
  orden integer not null default 0,
  -- Un producto tiene un precio único o una lista de opciones, nunca las dos cosas.
  check (num_nonnulls(precio, opciones) = 1),
  -- La categoría tiene que ser del mismo local. Si tiene productos, no se puede borrar.
  foreign key (categoria_id, local_id) references public.categorias (id, local_id)
);

create index on public.administradores (local_id);
create index on public.categorias (local_id);
create index on public.productos (local_id);
create index on public.productos (categoria_id, local_id);

-- El local que administra el usuario que inició sesión.
create function public.mi_local() returns uuid
language sql stable
set search_path = ''
as $$
  select local_id from public.administradores where usuario_id = (select auth.uid())
$$;

revoke execute on function public.mi_local() from public, anon;
grant execute on function public.mi_local() to authenticated;

-- Permisos: se empieza sin ninguno y se da solo lo necesario.
revoke all on public.locales, public.administradores, public.categorias, public.productos
  from anon, authenticated;

grant all on public.locales, public.administradores, public.categorias, public.productos
  to service_role;

-- Sin "pagado_hasta", que es información de Menuzo. Por eso hay que pedir las columnas
-- por su nombre: un "select *" sobre locales da error.
grant select (
  id, ruta, nombre, descripcion, direccion, telefono, logo, horarios,
  color_principal, color_acento, ejemplo, activo
) on public.locales to anon, authenticated;

grant update (nombre, descripcion, direccion, telefono, logo, horarios)
  on public.locales to authenticated;

grant select on public.administradores to authenticated;
grant select on public.categorias, public.productos to anon;
grant select, insert, update, delete on public.categorias, public.productos to authenticated;

-- Reglas: qué filas alcanza cada uno.
alter table public.locales enable row level security;
alter table public.administradores enable row level security;
alter table public.categorias enable row level security;
alter table public.productos enable row level security;

create policy "Todos ven los locales activos" on public.locales
  for select to anon using (activo);
create policy "Todos ven las categorías de locales activos" on public.categorias
  for select to anon using (local_id in (select id from public.locales where activo));
create policy "Todos ven los productos de locales activos" on public.productos
  for select to anon using (local_id in (select id from public.locales where activo));

create policy "Cada usuario ve qué local administra" on public.administradores
  for select to authenticated using (usuario_id = (select auth.uid()));

create policy "El administrador ve su local" on public.locales
  for select to authenticated using (id = (select public.mi_local()));
create policy "El administrador edita su local" on public.locales
  for update to authenticated
  using (id = (select public.mi_local())) with check (id = (select public.mi_local()));

create policy "El administrador maneja sus categorías" on public.categorias
  for all to authenticated
  using (local_id = (select public.mi_local())) with check (local_id = (select public.mi_local()));
create policy "El administrador maneja sus productos" on public.productos
  for all to authenticated
  using (local_id = (select public.mi_local())) with check (local_id = (select public.mi_local()));
