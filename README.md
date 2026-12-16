# La Papa Noticias — nuevo sitio

Rediseño del portal [lapapa.com.ar](https://www.lapapa.com.ar): actualidad política, económica y social de Tucumán.

Hecho con [Astro](https://astro.build): páginas estáticas, muy rápidas y bien indexables por Google.
Respeta la **Guía de Estilo** de la marca (logos, paleta roja/azul y tipografía Montserrat).

## Cómo correrlo

```bash
npm install
npm run dev       # desarrollo en http://localhost:4321
npm run build     # genera el sitio en dist/
npm run preview   # sirve dist/ localmente
```

## Qué incluye

- **Portada**: barra superior (fecha, clima, dólar), cabecera con logo, menú de secciones fijo al hacer scroll,
  cinta de *Último momento*, nota principal, columna *Lo último*, bloques por sección, *Lo más leído*,
  Opinión, newsletter y espacios de publicidad con tamaño reservado (sin saltos de diseño).
- **Nota**: volanta, título, bajada, autor, tiempo de lectura, barra de progreso, compartir
  (WhatsApp, Facebook, X, Telegram, copiar enlace y el menú nativo del celular), cambio de tamaño de letra,
  temas, relacionadas y datos estructurados `NewsArticle` para Google.
- **Secciones** (`/seccion/politica`, etc.), **buscador** (`/buscar`, también con la tecla `/`), **404** y **RSS** (`/rss.xml`).
- **Modo oscuro**, menú lateral en mobile, accesibilidad (navegación con teclado, foco visible, *reduced motion*).

## Estructura

```
public/brand/          Logos extraídos de la guía de estilo (SVG, rojo y blanco)
src/styles/global.css  Tokens de diseño: colores, tipografía, espaciados
src/lib/news.ts        ÚNICO punto de acceso al contenido (acá se conecta el CMS)
src/lib/site.ts        Datos del sitio: nombre, redes, contacto
src/data/demo.ts       Contenido de DEMOSTRACIÓN (ficticio)
src/components/        Cabecera, tarjetas de nota, ticker, newsletter, etc.
src/pages/             Portada, nota, sección, buscador, 404, RSS
```

## Notas reales (importación desde el sitio actual)

El sitio muestra las notas reales de lapapa.com.ar (Netfan CMS), importadas con autorización del cliente.

```bash
node scripts/importar-netfan.mjs            # trae las notas nuevas (conserva hasta 100)
node scripts/importar-netfan.mjs --max 300  # conservar más notas
```

- Guarda todo en `src/data/netfan.json`; si el archivo no existe, el sitio usa el contenido de demostración.
- Lee de a una página por segundo y no vuelve a pedir notas ya importadas.
- Las notas conservan sus direcciones originales (`/nota/23496/titulo`), para no perder Google ni enlaces compartidos.
- La tarea `.github/workflows/importar-notas.yml` lo corre cada 30 minutos y sube los cambios a `main`.
- Mientras el sitio nuevo no reemplace al actual, no se indexa en Google (`noindex`). Para el lanzamiento: variable `PUBLIC_INDEXAR=true` en Vercel.

## Pendiente / próximos pasos

- Conectar el CMS real (p. ej. la API REST de WordPress) reimplementando `src/lib/news.ts`.
- Reemplazar el contenido de demo y cargar imágenes reales (hoy se muestran placeholders de marca).
- Clima y cotizaciones del dólar en vivo (hoy son valores fijos en `Header.astro`).
- Redes sociales oficiales en `src/lib/site.ts` y proveedor de newsletter en `Newsletter.astro`.
