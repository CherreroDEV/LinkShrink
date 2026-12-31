# LinkShrink

LinkShrink acorta URLs y muestra los clics de cada enlace. El panel acepta el código o la URL corta completa.

## Capturas

<img width="933" height="703" alt="image" src="https://github.com/user-attachments/assets/b1e7b457-33e3-4ec4-858e-6fa53769eeb4" />
<img width="946" height="905" alt="image" src="https://github.com/user-attachments/assets/a291791f-d1f9-4870-a7cf-c24ef1cde361" />


## Arranque local

Usa Node.js 24 LTS y npm. Desde la raíz del proyecto, instala las dependencias con `npm install`. En PowerShell puedes usar `npm.cmd`.

Ejecuta `npm start` para iniciar la API y el frontend en un solo proceso. Abre [http://localhost:3000](http://localhost:3000). El servidor crea `linkshrink.db` al arrancar.

`PORT` cambia el puerto de escucha. En un despliegue con dominio público, configura `PUBLIC_ORIGIN` con el origen completo, por ejemplo `https://l.ejemplo.com`. Por defecto, el servidor usa el protocolo y el host de la solicitud.

## API

| Método | Ruta | Entrada | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/shorten` | JSON con `url` y `alias` opcional | 201 con `code` y `shortUrl` |
| GET | `/:code` | Código corto | 302 con el destino en `Location` |
| GET | `/api/stats/:code` | Código corto | 200 con `code`, `url`, `total`, `byDay` y `byDevice` |

```http
POST /api/shorten HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{"url":"https://example.org/guia","alias":"guia"}
```

Visita `http://localhost:3000/guia` y consulta `http://localhost:3000/api/stats/guia`. El registro del clic se ejecuta después de enviar la redirección, por lo que una consulta inmediata puede adelantarse a la escritura.

`total` y `byDevice` abarcan todo el historial. Cada elemento de `byDevice` contiene `device` y `clicks`. `byDay` devuelve siete pares de `date` y `clicks` en orden cronológico, desde seis días atrás hasta hoy en UTC. Los días sin actividad tienen cero clics.

La creación admite URLs HTTP y HTTPS absolutas de hasta 2048 caracteres. Rechaza credenciales, espacios, caracteres de control y destinos en el propio host. Los alias admiten de 1 a 48 letras ASCII, números, guiones y guiones bajos. Se reservan `api`, `assets`, `favicon`, `index` y `robots`. Sin alias, el servidor genera seis caracteres alfanuméricos mediante un generador criptográfico.

Los errores de creación devuelven un campo `error` en JSON. El estado 400 indica datos inválidos, 409 un alias ocupado, 413 un cuerpo superior a 8 KiB y 429 más de 30 solicitudes por IP en un minuto. Los enlaces desconocidos devuelven 404.

## Arquitectura

- `server/index.js` configura Express, el límite de solicitudes en memoria, las rutas y los archivos estáticos.
- `server/db.js` crea las tablas de enlaces y clics, activa las claves foráneas y configura SQLite en modo WAL.
- `server/shorten.js` valida la entrada e inserta el enlace con parámetros SQL. La clave primaria ignora las mayúsculas y resuelve las colisiones incluso ante solicitudes simultáneas. Los códigos automáticos se reintentan hasta diez veces.
- `server/analytics.js` consulta el destino y programa la escritura con `setImmediate`. Guarda la fecha UTC, el dispositivo y el navegador detectados por UAParser y el encabezado `Referer` cuando está disponible. El índice por código y fecha facilita las consultas del panel.
- `public/` contiene HTML, CSS y JavaScript modular. Express sirve Chart.js desde la instalación local. La copia al portapapeles requiere localhost o HTTPS.

SQLite simplifica el despliegue local porque guarda los datos en un archivo y se ejecuta dentro del proceso Node mediante `better-sqlite3`. La escritura diferida sigue siendo síncrona cuando se ejecuta. Si el proceso termina antes de ejecutar la tarea pendiente, ese clic puede perderse.
