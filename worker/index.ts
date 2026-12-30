/**
 * Worker del sitio de La Papa (lapapa-noticias).
 *
 * Los archivos del sitio (las páginas que arma Astro) se sirven solos y gratis,
 * sin pasar por acá. El worker solo atiende lo que no es un archivo:
 *   - /nota/ID/título   notas del archivo (las ~23.500 notas viejas de lapapa.com.ar), desde D1
 *   - /archivo/fotos/…  fotos de esas notas, desde R2
 *   - /api/buscar       buscador (todas las notas)
 *   - /api/anteriores   «Ver más» de la portada
 *   - /api/archivo      avance de la copia del archivo y de las fotos
 *   - /i/… y /ir/…      imágenes y clics de las publicidades del panel, con una
 *                       dirección neutra para que no las frenen los bloqueadores
 * Además, cada minuto recupera fotos faltantes del archivo (worker/fotos.ts).
 *   - direcciones viejas de lapapa.com.ar (principal.php, /noticias/…)
 */
import { renderNota, type NotaCompleta } from './plantilla';
import { recuperarFotos, type EnvFotos } from './fotos';
import { normalizar, nombreDeSeccion } from '../src/lib/secciones.mjs';
import type { NotaResumen } from '../src/lib/modelo';

interface Env {
  ASSETS: { fetch(req: Request | string): Promise<Response> };
  ARCHIVO: D1 & EnvFotos['ARCHIVO'];
  FOTOS: R2 & EnvFotos['FOTOS'];
}
interface D1 { prepare(sql: string): { bind(...v: unknown[]): { all<T>(): Promise<{ results: T[] }>; first<T>(): Promise<T | null> } } }
interface R2 { get(key: string): Promise<{ body: ReadableStream; httpEtag: string; writeHttpMetadata(h: Headers): void } | null> }
interface Ctx { waitUntil(p: Promise<unknown>): void }

interface FilaNota {
  id: number; slug: string; titulo: string; bajada: string | null; seccion: string;
  fecha: string; foto: string | null; cuerpo?: string; etiquetas?: string | null;
}

const MINUTO = 60;
const json = (data: unknown, segundos = 5 * MINUTO) =>
  new Response(JSON.stringify(data), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${segundos}` },
  });

/** URL pública de una foto: las copiadas a R2 se sirven desde /archivo/… */
const urlFoto = (foto: string | null) => (!foto ? null : foto.startsWith('fotos/') ? `/archivo/${foto}` : foto);

const resumen = (f: FilaNota): NotaResumen => ({
  id: f.id,
  ruta: `${f.id}/${f.slug}`,
  titulo: f.titulo,
  bajada: f.bajada ?? '',
  seccion: f.seccion,
  seccionNombre: nombreDeSeccion(f.seccion),
  fecha: f.fecha,
  foto: urlFoto(f.foto),
});

const COLUMNAS = 'id, slug, titulo, bajada, seccion, fecha, foto';

/** Guarda en la caché de Cloudflare las respuestas que no cambian seguido. */
// ---------- mapa del sitio (para Google) ----------

const SITIO = 'https://www.lapapa.com.ar';
const NOTAS_POR_MAPA = 10000;
const xml = (cuerpo: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${cuerpo}`, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** /sitemap.xml: índice con la parte del sitio y las partes del archivo de notas viejas. */
async function mapaIndice(env: Env): Promise<Response> {
  const fila = await env.ARCHIVO.prepare('SELECT COUNT(*) AS n FROM notas').first<{ n: number }>();
  const partes = Math.ceil((fila?.n ?? 0) / NOTAS_POR_MAPA);
  const mapas = ['/sitemap-sitio.xml', ...Array.from({ length: partes }, (_, i) => `/sitemap-archivo-${i + 1}.xml`)];
  return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${mapas.map((m) => `<sitemap><loc>${SITIO}${m}</loc></sitemap>`).join('')}</sitemapindex>`);
}

/** /sitemap-archivo-N.xml: de a 10.000 notas del archivo, de la más vieja a la más nueva. */
async function mapaArchivo(env: Env, parte: number): Promise<Response> {
  const { results } = await env.ARCHIVO.prepare('SELECT id, slug, fecha FROM notas ORDER BY id LIMIT ? OFFSET ?')
    .bind(NOTAS_POR_MAPA, (parte - 1) * NOTAS_POR_MAPA).all<{ id: number; slug: string; fecha: string }>();
  if (!results.length) return new Response('No encontrado', { status: 404 });
  const urls = results.map((n) => `<url><loc>${SITIO}/nota/${n.id}/${escXml(n.slug)}</loc><lastmod>${escXml(n.fecha)}</lastmod></url>`);
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
}

async function conCache(req: Request, ctx: Ctx, hacer: () => Promise<Response>): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const guardada = await cache.match(req);
  if (guardada) return guardada;
  const res = await hacer();
  if (res.ok) ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}

async function noEncontrada(env: Env, origen: string): Promise<Response> {
  const pagina = await env.ASSETS.fetch(new Request(`${origen}/404`));
  return new Response(pagina.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

// ---------- notas del archivo ----------

async function nota(env: Env, url: URL, id: number, slug: string | undefined): Promise<Response> {
  const fila = await env.ARCHIVO.prepare(`SELECT ${COLUMNAS}, cuerpo, etiquetas FROM notas WHERE id = ?`).bind(id).first<FilaNota>();
  if (!fila) return id >= PRIMERA_DEL_PANEL ? notaRecienPublicada(env, url, id, slug) : noEncontrada(env, url.origin);
  // Misma nota con otro título en la dirección (o sin título): a la dirección correcta
  if (slug !== fila.slug) return Response.redirect(`${url.origin}/nota/${id}/${fila.slug}`, 301);

  const { results: relacionadas } = await env.ARCHIVO.prepare(
    `SELECT ${COLUMNAS} FROM notas WHERE seccion = ? AND fecha < ? AND foto IS NOT NULL ORDER BY fecha DESC LIMIT 3`,
  ).bind(fila.seccion, fila.fecha).all<FilaNota>();

  const completa: NotaCompleta = {
    ...resumen(fila),
    cuerpo: fila.cuerpo ?? '',
    temas: (fila.etiquetas ?? '').split(',').map((t) => t.trim()).filter(Boolean),
  };
  const html = await renderNota(env, url.origin, completa, relacionadas.map(resumen));
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${60 * MINUTO}` },
  });
}

// ---------- notas recién publicadas en el panel ----------
// El sitio tarda unos minutos en rearmarse después de publicar. Mientras tanto, la nota
// se arma acá con los datos del panel, así el link ya funciona (y WhatsApp/X muestran la foto)
// desde el primer momento. Cuando el sitio termina de rearmarse, se usa la página normal.

const PRIMERA_DEL_PANEL = 50000;
const PANEL = 'https://lapapa-panel.lapapa-noticias.workers.dev';

interface NotaDelPanel {
  numero: number; slug: string; titulo: string; bajada?: string | null; cuerpoHtml?: string | null;
  fechaPublicacion?: string | null; createdAt: string; temas?: string[] | null;
  seccion?: { slug?: string; nombre?: string } | number | null;
  foto?: { url?: string | null; sizes?: { grande?: { url?: string | null } } } | number | null;
}

async function notaRecienPublicada(env: Env, url: URL, id: number, slug: string | undefined): Promise<Response> {
  const q = `where[numero][equals]=${id}&where[_status][equals]=published&depth=1&limit=1`;
  const r = await fetch(`${PANEL}/api/notas?${q}`, { signal: AbortSignal.timeout(10000) }).catch(() => null);
  const n = r?.ok ? ((await r.json()) as { docs?: NotaDelPanel[] }).docs?.[0] : undefined;
  const fecha = n ? n.fechaPublicacion ?? n.createdAt : '';
  if (!n || +new Date(fecha) > Date.now()) return noEncontrada(env, url.origin);
  if (slug !== n.slug) return Response.redirect(`${url.origin}/nota/${id}/${n.slug}`, 302);

  const sec = typeof n.seccion === 'object' && n.seccion ? n.seccion : null;
  const seccion = sec?.slug ? normalizar(sec.slug) : 'actualidad';
  const foto = typeof n.foto === 'object' && n.foto ? n.foto.sizes?.grande?.url ?? n.foto.url : null;
  const conPanel = (u: string) => (u.startsWith('/') ? PANEL + u : u);
  const completa: NotaCompleta = {
    id: n.numero,
    ruta: `${n.numero}/${n.slug}`,
    titulo: n.titulo,
    bajada: n.bajada ?? '',
    seccion,
    seccionNombre: sec?.nombre ?? nombreDeSeccion(seccion),
    fecha,
    foto: foto ? conPanel(foto) : null,
    cuerpo: (n.cuerpoHtml ?? '').replace(/href="\/api\/archivos\/file\//g, 'href="/documentos/').replace(/(src|href)="\/api\//g, `$1="${PANEL}/api/`),
    temas: n.temas ?? [],
  };
  const { results: relacionadas } = await env.ARCHIVO.prepare(
    `SELECT ${COLUMNAS} FROM notas WHERE seccion = ? AND foto IS NOT NULL ORDER BY fecha DESC LIMIT 3`,
  ).bind(seccion).all<FilaNota>();
  const html = await renderNota(env, url.origin, completa, relacionadas.map(resumen));
  // Poco tiempo en caché: si la corrigen en el panel, el cambio se ve enseguida
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${2 * MINUTO}` },
  });
}

// ---------- fotos ----------

async function foto(env: Env, clave: string): Promise<Response> {
  const obj = await env.FOTOS.get(clave);
  if (!obj) return new Response('No encontrada', { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(obj.body, { headers });
}

// ---------- buscador ----------

/** Arma la consulta para el índice de búsqueda: cada palabra, también como comienzo de palabra. */
function consultaFts(q: string): string {
  const palabras = q
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((p) => p.length >= 2)
    .slice(0, 8);
  return palabras.map((p) => `"${p}"*`).join(' ');
}

async function buscar(env: Env, url: URL): Promise<Response> {
  const q = (url.searchParams.get('q') ?? '').slice(0, 120);
  const desde = Math.max(0, Math.min(500, Number(url.searchParams.get('desde')) || 0));
  const consulta = consultaFts(q);
  if (!consulta) return json({ resultados: [], hayMas: false });
  const POR_PAGINA = 20;
  // Relevancia (el título pesa más que la bajada y el texto), con preferencia por lo más nuevo
  const { results } = await env.ARCHIVO.prepare(
    `SELECT n.id, n.slug, n.titulo, n.bajada, n.seccion, n.fecha, n.foto
       FROM notas_fts JOIN notas n ON n.id = notas_fts.rowid
      WHERE notas_fts MATCH ?
      ORDER BY bm25(notas_fts, 8.0, 3.0, 1.0) / (1.0 + (julianday('now') - julianday(n.fecha)) / 180.0)
      LIMIT ? OFFSET ?`,
  ).bind(consulta, POR_PAGINA + 1, desde).all<FilaNota>();
  return json({ resultados: results.slice(0, POR_PAGINA).map(resumen), hayMas: results.length > POR_PAGINA });
}

// ---------- «Ver más» ----------

async function anteriores(env: Env, url: URL): Promise<Response> {
  const antes = url.searchParams.get('antes') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(antes)) return json({ resultados: [] });
  const cuantas = Math.max(1, Math.min(30, Number(url.searchParams.get('cuantas')) || 10));
  // Con ?seccion=, solo las notas de esa sección (para el «Ver más» de cada sección)
  const pedida = url.searchParams.get('seccion');
  const seccion = pedida && normalizar(pedida) === pedida ? pedida : null;
  const { results } = await (seccion
    ? env.ARCHIVO.prepare(`SELECT ${COLUMNAS} FROM notas WHERE seccion = ? AND fecha < ? ORDER BY fecha DESC LIMIT ?`).bind(seccion, antes, cuantas)
    : env.ARCHIVO.prepare(`SELECT ${COLUMNAS} FROM notas WHERE fecha < ? ORDER BY fecha DESC LIMIT ?`).bind(antes, cuantas)
  ).all<FilaNota>();
  return json({ resultados: results.map(resumen) }, 60 * MINUTO);
}

// ---------- avance del archivo ----------

async function estado(env: Env): Promise<Response> {
  const uno = <T>(sql: string) => env.ARCHIVO.prepare(sql).bind().first<T>();
  const [notas, hasta, ultima, fotos] = await Promise.all([
    uno<{ n: number }>('SELECT COUNT(*) AS n FROM notas'),
    uno<{ valor: string }>(`SELECT valor FROM progreso WHERE clave = 'ultimo_id'`),
    uno<{ fecha: string }>('SELECT MIN(fecha) AS fecha FROM notas'),
    env.ARCHIVO.prepare('SELECT estado, COUNT(*) AS n FROM fotos_faltantes GROUP BY estado').bind().all<{ estado: string; n: number }>(),
  ]);
  return json({
    notas: notas?.n ?? 0,
    copiadoHastaLaNota: Number(hasta?.valor ?? 0),
    notaMasVieja: ultima?.fecha ?? null,
    fotosFaltantes: Object.fromEntries(fotos.results.map((r) => [r.estado, r.n])),
  }, 60);
}

// ---------- publicidades ----------

/** Dirección del panel guardada en /i/… o /ir/… (base64url). Solo se aceptan las del panel. */
function delPanel(codigo: string, ruta: RegExp): URL | null {
  try {
    const u = new URL(atob(codigo.replace(/-/g, '+').replace(/_/g, '/')));
    const host = u.hostname;
    const esPanel = host === 'lapapa-panel.lapapa-noticias.workers.dev' || host === 'lapapa.com.ar' || host.endsWith('.lapapa.com.ar');
    return u.protocol === 'https:' && esPanel && ruta.test(u.pathname) ? u : null;
  } catch {
    return null;
  }
}

async function imagenAviso(codigo: string): Promise<Response> {
  const u = delPanel(codigo, /^\/api\/media\/file\/[^/]+$/);
  if (!u) return new Response('No encontrada', { status: 404 });
  const res = await fetch(u.toString());
  if (!res.ok) return new Response('No encontrada', { status: 404 });
  const headers = new Headers({ 'content-type': res.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'public, max-age=86400' });
  return new Response(res.body, { headers });
}

async function clicAviso(codigo: string): Promise<Response> {
  const u = delPanel(codigo, /^\/api\/publicidades\/\d+\/clic$/);
  if (!u) return new Response('No encontrado', { status: 404 });
  // El panel cuenta el clic y responde con la dirección del anunciante
  const res = await fetch(u.toString(), { redirect: 'manual' });
  const destino = res.headers.get('location');
  if (!destino) return new Response('Aviso sin enlace', { status: 404 });
  return new Response(null, { status: 302, headers: { location: destino, 'cache-control': 'no-store' } });
}

// ---------- documentos (PDF de las notas) ----------

/** Archivo subido al panel (PDF, Word...), servido con la dirección del sitio; el visor de la nota lee los PDF de acá. */
async function documento(nombre: string): Promise<Response> {
  if (!/^[^/]+\.[a-z0-9]{2,5}$/i.test(nombre)) return new Response('No encontrado', { status: 404 });
  const res = await fetch(`${PANEL}/api/archivos/file/${encodeURIComponent(decodeURIComponent(nombre))}`, { signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!res?.ok) return new Response('No encontrado', { status: 404 });
  const esPdf = /\.pdf$/i.test(nombre);
  const largo = res.headers.get('content-length');
  return new Response(res.body, {
    headers: {
      'content-type': esPdf ? 'application/pdf' : res.headers.get('content-type') ?? 'application/octet-stream',
      'content-disposition': esPdf ? 'inline' : 'attachment',
      'cache-control': 'public, max-age=3600',
      ...(largo ? { 'content-length': largo } : {}),
    },
  });
}

// ---------- direcciones viejas de lapapa.com.ar ----------

function direccionVieja(url: URL): string | null {
  const p = url.pathname.toLowerCase();
  if (p === '/principal.php' || p === '/index.php') return '/';
  if (p === '/archivo.php') return '/buscar';
  if (p === '/contacto.php') return '/contacto';
  const seccion = /^\/noticias\/\d+\/([^/]+)/.exec(p);
  if (seccion) return `/seccion/${normalizar(seccion[1])}`;
  return null;
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    const ruta = url.pathname.replace(/\/+$/, '') || '/';
    try {
      const n = /^\/nota\/(\d+)(?:\/([^/]+))?$/.exec(ruta);
      if (n) return await conCache(req, ctx, () => nota(env, url, Number(n[1]), n[2]));
      if (ruta.startsWith('/documentos/')) return await conCache(req, ctx, () => documento(ruta.slice('/documentos/'.length)));
      if (ruta.startsWith('/archivo/fotos/')) return await conCache(req, ctx, () => foto(env, ruta.slice('/archivo/'.length)));
      // Fotos con la dirección del servidor viejo (lapapa.com.ar/12-2026/foto.jpg): desde el cambio de
      // dominio esa dirección es este sitio, así que salen de la copia del archivo (fotos/12-2026/foto.jpg)
      if (/^\/\d{2}-\d{4}\/[^/]+$/.test(ruta)) return await conCache(req, ctx, () => foto(env, 'fotos' + ruta));
      if (ruta === '/api/buscar') return await conCache(req, ctx, () => buscar(env, url));
      if (ruta === '/api/anteriores') return await conCache(req, ctx, () => anteriores(env, url));
      if (ruta === '/api/archivo') return await estado(env);
      if (ruta === '/sitemap.xml') return await conCache(req, ctx, () => mapaIndice(env));
      const mapa = /^\/sitemap-archivo-(\d{1,3})\.xml$/.exec(ruta);
      if (mapa) return await conCache(req, ctx, () => mapaArchivo(env, Number(mapa[1])));
      const aviso = /^\/(i|ir)\/([\w-]+)$/.exec(ruta);
      if (aviso) return aviso[1] === 'i' ? await conCache(req, ctx, () => imagenAviso(aviso[2])) : await clicAviso(aviso[2]);
      const vieja = direccionVieja(url);
      if (vieja) return Response.redirect(url.origin + vieja, 301);
    } catch (e) {
      console.error('Error en el worker:', e);
      return new Response('Hubo un problema. Probá de nuevo en un momento.', { status: 503 });
    }
    return noEncontrada(env, url.origin);
  },

  // Cada minuto: algunas fotos faltantes del archivo
  async scheduled(_evento: unknown, env: Env, ctx: Ctx): Promise<void> {
    ctx.waitUntil(recuperarFotos(env).catch((e) => console.error('Recuperación de fotos:', e)));
  },
};
