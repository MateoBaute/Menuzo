# Menuzo

Menús digitales para locales de comida. Cada local tiene su propia ruta:

- `/`: lista de locales
- `/panel`: panel del administrador de cada local
- `/n/horno-tomasa` y `/n/cafe-nublado`: menús de ejemplo, con datos inventados

## Usarlo en tu computadora

Necesitás Node.js 20.9 o más nuevo.

```bash
npm install
npm run dev
```

Después abrí http://localhost:3000.

## Agregar un local

1. Copiá `src/locales/horno-tomasa.ts` con el nombre del local nuevo y cambiá los datos. Quitá la línea `ejemplo: true` para que no aparezca el aviso.
2. Si hay fotos, guardalas en `public/locales/<nombre-del-local>/`. Son opcionales, y quedan mejor cuadradas.
3. Sumá el local en `src/locales/index.ts`. El texto entre comillas es su ruta: `"mi-local"` se abre en `/n/mi-local`.

Los campos disponibles están en `src/locales/tipos.ts`. Para ver los cambios publicados hay que subirlos al repositorio.

## Panel de los locales

En `/panel` entra el administrador de cada local con su email y contraseña. La base de datos y los usuarios están en Supabase, y `supabase/migrations/` tiene las tablas y los permisos. Las fotos de los productos se guardan en Supabase Storage, en `fotos`. Los menús públicos todavía salen de `src/locales/`, así que lo que se cambia en el panel no se ve en ellos.

Para darle acceso a un local:

1. En Supabase, entrá a Authentication > Users > Add user y creá el usuario con su email y contraseña. Marcá "Auto Confirm User".
2. En SQL Editor, uní el usuario a su local:

```sql
insert into administradores (usuario_id, local_id)
select u.id, l.id from auth.users u, locales l
where u.email = 'email@del-local.com' and l.ruta = 'horno-tomasa';
```

## Revisar antes de subir

```bash
npm run build
```
