# Menuzo

Menús digitales para locales de comida. Cada local tiene su propia ruta:

- `/`: lista de locales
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

## Base de datos

`supabase/migrations/` tiene las tablas y los permisos para el panel de los locales, pensados para Supabase. Todavía no están conectados: por ahora los menús salen de `src/locales/`.

## Revisar antes de subir

```bash
npm run build
```
