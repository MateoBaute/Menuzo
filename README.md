# Menuzo

Menús digitales para locales de comida. Cada local tiene su propia ruta:

- `/`: lista de locales
- `/panel`: panel del administrador de cada local
- `/admin`: panel de quien maneja Menuzo
- `/n/<ruta>`: menú de un local, por ejemplo `/n/horno-tomasa`

Todo lo que se ve en los menús sale de la base de datos en Supabase. En el código no hay datos de locales.

## Usarlo en tu computadora

Necesitás Node.js 20.9 o más nuevo.

```bash
npm install
npm run dev
```

Después abrí http://localhost:3000.

## Tema claro y oscuro

Toda la web usa el tema del dispositivo hasta que se toca el botón del sol o la luna, y después recuerda lo elegido en ese navegador. Los colores de los dos temas están al principio de `src/app/globals.css`.

## Animaciones

Están hechas con lo que trae el navegador, sin librerías. En `src/app/animaciones.css` están las que se resuelven con CSS, y en `src/app/animaciones.tsx` las que necesitan medir algo o esperar a que termine una salida:

- `Despliegue` y `Lista`: abren y cierran de a poco lo que aparece o se saca
- `Desplegable`: un `<details>` animado
- `Ventana` y `cerrar`: una ventana con animación de entrada y de salida
- `Marcador`: el fondo de lo elegido, que se desliza de una opción a otra

Si el dispositivo tiene activado "Reducir movimiento", los cambios se ven al instante.

## Panel del dueño

En `/admin`, quien maneja Menuzo ve todos los locales y puede:

- dar de alta un local, con su nombre y la dirección de su menú (`mi-local` se abre en `/n/mi-local`)
- darlo de baja: se oculta el menú y se corta su panel, sin borrar nada
- eliminarlo: borra para siempre el local, sus productos, sus fotos y su usuario
- anotar hasta cuándo pagó; al vencer solo se avisa, no se da de baja solo
- crear el enlace para que el local elija su contraseña. Sirve una sola vez, vence en 3 horas y también se usa si se la olvida. La duración está en dos lugares que tienen que coincidir: `src/enlaces.ts` y, en Supabase, Authentication > Sign In / Providers > Email > "Email OTP expiration" (en segundos: 10800)

Entra desde la misma pantalla que los locales. Para sumar a alguien, en SQL Editor de Supabase:

```sql
insert into duenos (usuario_id)
select id from auth.users where email = 'tu@email.com';
```

La primera vez, `/admin` pide activar un segundo paso con Google Authenticator u otra app de códigos. Después, cada vez que se inicia sesión pide el código de la app además de la contraseña. Si se pierde el celular, en SQL Editor de Supabase se borra la clave y el panel vuelve a pedir la activación:

```sql
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'tu@email.com');
```

Lo que se hace desde este panel pasa por la función `supabase/functions/accesos`, que corre en Supabase y rechaza a quien no escribió el código.

## Panel de los locales

En `/panel` entra el administrador de cada local con su email y contraseña, y maneja sus productos, pedidos, categorías y datos. La base de datos y los usuarios están en Supabase, y `supabase/migrations/` tiene las tablas y los permisos. Las fotos y los logos se guardan en Supabase Storage, en `fotos`.

### Colores del menú

Abajo de todo en "Datos del local", el administrador elige una combinación o dos colores propios. El principal tiñe el fondo del menú y pinta los botones en el tema claro; el segundo marca la categoría que se está mirando y pinta los botones en el tema oscuro. Si un color casi no se distingue del fondo, el menú lo oscurece o lo aclara un poco, y el texto de los botones pasa solo a blanco o negro. El panel del local usa los mismos colores; quien maneja Menuzo elige los suyos abajo de todo en `/admin`, y la pantalla de entrada lleva los de Menuzo. Las combinaciones están en `src/colores.ts`. Si el local no tiene logo, se muestra su inicial sobre el color principal.

### Verificar el mail

Es opcional. En "Datos del local", el administrador abre "Verificar tu mail" y pide un código de 6 números, que le llega al mail con el que entra, y lo escribe ahí. El código vence en 15 minutos, se puede probar 5 veces y se pueden pedir 5 por día. Quién verificó queda en la tabla `verificaciones_mail`.

Los mails los manda la función `supabase/functions/verificar-mail`. La cuenta se configura en Supabase, en Edge Functions > Secrets, y nunca en el código:

- `SMTP_USUARIO`: la dirección de Gmail
- `SMTP_CLAVE`: una [contraseña de aplicación](https://myaccount.google.com/apppasswords) de esa cuenta, no la contraseña común. Si se cambia la contraseña de Google, hay que crear otra

Para usar otro servicio, como Resend, también se cargan `SMTP_SERVIDOR` y `SMTP_DESDE` (la dirección que ve quien recibe el mail). El puerto es el 465.

## Pedidos por WhatsApp

En el menú, el cliente arma un pedido y el botón "Finalizar y enviar pedido" pregunta si está seguro y, al confirmar, abre WhatsApp con el mensaje escrito para el local. No se cobra nada.

Al confirmar, el pedido también queda en la tabla `pedidos` y el local lo ve en `/panel/pedidos`, con productos, precios, entrega y aclaraciones. Ahí se filtran por hoy, esta semana (desde el lunes) o una fecha, siempre con la hora de Uruguay. Se guarda aunque el cliente después no mande el mensaje, porque WhatsApp no avisa si lo mandó. Los clientes solo pueden crear pedidos, con la función `crear_pedido` de la base, que toma los nombres y precios del menú y acepta hasta 20 por minuto y 500 por día para cada local. Solo el administrador de ese local los puede leer.

El pedido va al teléfono de los datos del local, que tiene que ser un celular uruguayo (`099 123 456`) o un número con `+` y código de país. Es obligatorio para guardar los datos del local. Si un local todavía no lo cargó, su menú se ve sin botones para pedir, con un aviso para el cliente, y el panel se lo reclama. Los locales de ejemplo siguen la misma regla.

El cliente elige entre retirar y delivery. En delivery la dirección es obligatoria, va como texto, y el mensaje le pregunta al local si el envío tiene costo extra. "Usar mi ubicación actual" la completa con la puerta más cercana según el [servicio público de direcciones de Uruguay](https://direcciones.ide.uy), que es gratuito y no pide clave. El navegador le manda la ubicación directo a ese servicio y Menuzo no la guarda.

## Revisar antes de subir

```bash
npm run build
```
