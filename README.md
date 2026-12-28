# Menuzo

Menús digitales para locales de comida. Cada local tiene su propia ruta:

- `/`: lista de locales
- `/panel`: panel del administrador de cada local
- `/n/<ruta>`: menú de un local, por ejemplo `/n/horno-tomasa`

Todo lo que se ve en los menús sale de la base de datos en Supabase. En el código no hay datos de locales.

## Usarlo en tu computadora

Necesitás Node.js 20.9 o más nuevo.

```bash
npm install
npm run dev
```

Después abrí http://localhost:3000.

## Agregar un local

En Supabase, entrá a SQL Editor y creá el local. La ruta va en minúsculas, sin espacios ni tildes: `mi-local` se abre en `/n/mi-local`.

```sql
insert into locales (ruta, nombre) values ('mi-local', 'Mi Local');
```

Los colores se cambian en la tabla `locales`: el principal es el fondo del encabezado y conviene oscuro, y el de acento es el de los botones y conviene claro. Para pausar un menú, poné `activo` en `false`. Los cambios hechos en Supabase tardan alrededor de un minuto en verse.

## Panel de los locales

En `/panel` entra el administrador de cada local con su email y contraseña, y maneja sus productos, categorías y datos. La base de datos y los usuarios están en Supabase, y `supabase/migrations/` tiene las tablas y los permisos. Las fotos y los logos se guardan en Supabase Storage, en `fotos`.

### Dar acceso a un local

En el panel, entrá a "Accesos de los locales", escribí el email del local y mandale el enlace. Sirve una sola vez, vence en 1 hora y el local elige ahí su contraseña. Si se la olvida, se crea otro enlace desde el mismo lugar.

Esa pantalla solo la ve quien maneja Menuzo. Para sumar a alguien, en SQL Editor:

```sql
insert into duenos (usuario_id)
select id from auth.users where email = 'tu@email.com';
```

Los enlaces los crea la función `supabase/functions/accesos`, que corre en Supabase.

## Revisar antes de subir

```bash
npm run build
```
