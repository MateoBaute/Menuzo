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

Los colores se cambian en la tabla `locales`: el principal es el fondo del encabezado y conviene oscuro, y el de acento es el de los botones y conviene claro. Los cambios se ven la próxima vez que se abre el menú.

## Panel de los locales

En `/panel` entra el administrador de cada local con su email y contraseña, y maneja sus productos, categorías y datos. La base de datos y los usuarios están en Supabase, y `supabase/migrations/` tiene las tablas y los permisos. Las fotos y los logos se guardan en Supabase Storage, en `fotos`.

### Verificar el mail

En "Datos del local", el administrador pide un código de 6 números, que le llega al mail con el que entra, y lo escribe ahí. El código vence en 15 minutos, se puede probar 5 veces y se pueden pedir 5 por día. Quién verificó queda en la tabla `verificaciones_mail`.

Los mails los manda la función `supabase/functions/verificar-mail`. La cuenta se configura en Supabase, en Edge Functions > Secrets, y nunca en el código:

- `SMTP_USUARIO`: la dirección de Gmail
- `SMTP_CLAVE`: una [contraseña de aplicación](https://myaccount.google.com/apppasswords) de esa cuenta, no la contraseña común. Si se cambia la contraseña de Google, hay que crear otra

Para usar otro servicio, como Resend, también se cargan `SMTP_SERVIDOR` y `SMTP_DESDE` (la dirección que ve quien recibe el mail). El puerto es el 465.

### Verificar el teléfono

También en "Datos del local", el administrador pide un código, que le llega por SMS al número que recibe los pedidos, y lo escribe ahí. Es optativo, funciona solo con celulares uruguayos, y si el local cambia el número hay que verificarlo de nuevo.

Los SMS los manda Google (Firebase Authentication) a través de la función `supabase/functions/verificar-telefono`. El código vence en 10 minutos y se puede probar 5 veces. Google no cobra los primeros 10 SMS de cada día y exige una cuenta de facturación. Para no pagar nunca, la función `reservar_sms` de la base deja mandar 10 cada 24 horas entre todos los locales, y 3 por local.

En Firebase, Authentication tiene que tener activado "Teléfono", la región de SMS limitada a Uruguay y el dominio del sitio en "Dominios autorizados". La clave de API web se carga en Supabase, en Edge Functions > Secrets, como `FIREBASE_CLAVE`. No va en el código: quien la tenga podría pedir SMS sin pasar por el tope.

## Pedidos por WhatsApp

En el menú, el cliente arma un pedido y el botón "Finalizar y enviar pedido" abre WhatsApp con el mensaje escrito para el local. No se cobra ni se guarda nada en la base.

El pedido va al teléfono de los datos del local, que tiene que ser un celular uruguayo (`099 123 456`) o un número con `+` y código de país. Es obligatorio para guardar los datos del local. Si un local todavía no lo cargó, su menú se ve sin botones para pedir y el panel se lo reclama. En los locales de ejemplo, WhatsApp pregunta a quién mandarlo.

El cliente elige entre retirar y delivery. En delivery la dirección es obligatoria, va como texto, y el mensaje le pregunta al local si el envío tiene costo extra. "Usar mi ubicación actual" la completa con la puerta más cercana según el [servicio público de direcciones de Uruguay](https://direcciones.ide.uy), que es gratuito y no pide clave. El navegador le manda la ubicación directo a ese servicio y Menuzo no la guarda.

## Revisar antes de subir

```bash
npm run build
```
