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

Para darle acceso a un local:

1. En Supabase, entrá a Authentication > Users > Add user y creá el usuario con su email y contraseña. Marcá "Auto Confirm User".
2. En SQL Editor, uní el usuario a su local:

```sql
insert into administradores (usuario_id, local_id)
select u.id, l.id from auth.users u, locales l
where u.email = 'email@del-local.com' and l.ruta = 'mi-local';
```

## Revisar antes de subir

```bash
npm run build
```
