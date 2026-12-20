# Panel de La Papa Noticias

Panel de la redacción hecho con [Payload CMS](https://payloadcms.com) (Next.js). Acá se cargan las notas; al publicar, el sitio (carpeta raíz del repositorio) se vuelve a armar solo.

## Qué tiene

- **Notas**: volanta, título, bajada, foto con epígrafe, texto con editor, sección, temas, autor o firma, "Destacar en portada", "Último momento" y fecha de publicación. Guardado automático y borradores.
- **Roles**: Administrador (todo), Editor (publica) y Periodista (escribe y guarda borradores, no publica; edita solo sus notas). El primer usuario que se crea queda como Administrador.
- **Secciones** (se cargan solas la primera vez), **Fotos** (se achican solas a 400, 800 y 1600 px en WebP) y **Portada** ("Temas del día" elegidos a mano).
- Todo en español, con la marca de La Papa. Las notas nuevas se numeran desde 50001 para no chocar con las de Netfan.

## Ponerlo en Vercel

1. **Proyecto nuevo**: en Vercel, *Add New → Project*, elegir este mismo repositorio y en **Root Directory** poner `panel`. Framework: Next.js.
2. **Base de datos**: en el proyecto del panel, pestaña **Storage → Create Database → Neon (Postgres)**, plan gratuito, y conectarla al proyecto. Vercel agrega `DATABASE_URL` sola.
3. **Fotos**: en **Storage → Create → Blob**, conectarlo al proyecto. Vercel agrega `BLOB_READ_WRITE_TOKEN`.
4. **Variables** (*Settings → Environment Variables*):
   - `PAYLOAD_SECRET`: una frase larga y secreta (por ejemplo, 40 letras y números al azar).
   - `SITIO_DEPLOY_HOOK_URL`: dirección del Deploy Hook del sitio (Vercel: *Settings → Git → Deploy Hooks*; Cloudflare: *Settings → Builds → Deploy Hooks*), rama `main`. Admite varias separadas por coma (sin espacios) para avisar a más de un sitio.
5. **Deploy**. Al arrancar, el panel crea las tablas y las secciones solo.
6. **Crear el primer usuario enseguida**: entrar a `https://<panel>.vercel.app/admin`. El primero que se registra queda como Administrador.
7. **Conectar el sitio**: en el proyecto **del sitio**, agregar la variable `PANEL_URL` con la dirección del panel (`https://<panel>.vercel.app`, sin barra final) y volver a desplegar.

Desde ese momento, cada vez que se publica, edita o borra una nota publicada, el sitio se actualiza solo en alrededor de un minuto.

## Probarlo en la computadora

```bash
cd panel
cp .env.example .env   # y completar PAYLOAD_SECRET
npm install
npm run dev            # http://localhost:3000/admin
```

Sin `DATABASE_URL` usa un archivo SQLite local.

## Si se cambian los campos

Al agregar o cambiar campos hay que generar una migración de Postgres y subirla junto con el cambio:

```bash
DATABASE_URL=postgres://... BLOB_READ_WRITE_TOKEN=vercel_blob_rw_x_y npm run payload migrate:create nombre-del-cambio
```

Importante: generarla con `BLOB_READ_WRITE_TOKEN` definido (aunque sea de prueba), porque el almacenamiento de fotos de Vercel agrega una columna a la tabla de fotos. En Vercel las migraciones se aplican solas al arrancar.

## Cloudflare (Workers + D1 + R2)

El panel corre en Cloudflare Workers con [OpenNext](https://opennext.js.org/cloudflare):

- **Base de datos:** D1 `lapapa-panel` (binding `D1`, su ID va en `wrangler.jsonc`).
- **Fotos:** R2 `lapapa-fotos` (binding `R2`). Por ahora se guardan en su tamaño original (en Workers no existe `sharp`).
- **Proyecto en Cloudflare:** Worker `lapapa-panel` conectado a GitHub, *Path* `panel`, *Deploy command* `npm run deploy`
  (aplica las migraciones en D1, arma con OpenNext y despliega).
- **Secretos del Worker** (*Settings → Variables and Secrets*): `PAYLOAD_SECRET` y `SITIO_DEPLOY_HOOK_URL`.
- `NEXT_PUBLIC_SITIO_URL` está en `.env.production` (no es secreto).

En la computadora: `npx payload migrate` crea la base local de prueba y `npm run preview` levanta el panel con el motor de Cloudflare.
Después de cambiar colecciones: `npx payload migrate:create nombre`.
