/**
 * Fotos del archivo de notas viejas. Lo comparten el importador
 * (scripts/archivo.mjs, en GitHub) y el worker del sitio, que recupera de a
 * poco las fotos que no se pudieron copiar (worker/fotos.ts).
 */

export const UA_FOTOS = 'LaPapa-Importador/1.0 (rediseno autorizado del sitio)';

/**
 * Clave en R2 para una foto: «fotos/01-2026/resize_123.png» si es de lapapa.com.ar,
 * «fotos/ext/sitio.com/ruta.jpg» si es de otro sitio (muchas ya no existen, como Télam).
 */
export function claveFoto(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const ruta = decodeURIComponent(u.pathname).replace(/^\/+/, '').replace(/[^\w./-]+/g, '_');
    if (!ruta) return null;
    if (/(^|\.)lapapa\.com\.ar$/i.test(u.hostname)) return `fotos/${ruta}`;
    return `fotos/ext/${u.hostname.toLowerCase()}/${ruta}${u.search ? '_' + u.search.slice(1).replace(/[^\w-]+/g, '_').slice(0, 40) : ''}`;
  } catch {
    return null;
  }
}

export function tipoPorContenido(b) {
  const hex = (n) => [...b.slice(0, n)].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (hex(3) === 'ffd8ff') return 'image/jpeg';
  if (hex(4) === '89504e47') return 'image/png';
  if (hex(4) === '47494638') return 'image/gif';
  if (hex(4) === '52494646' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Baja una imagen. Devuelve { bytes, tipo } o { error, definitivo } (definitivo: no tiene sentido reintentar). */
export async function bajar(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA_FOTOS }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) return { error: `HTTP ${res.status}`, definitivo: [400, 401, 403, 404, 410].includes(res.status) };
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Algunas fotos vienen con extensión rara (.peg) y sin tipo de imagen: se mira el contenido
    const tipo = /^image\//.test(res.headers.get('content-type') ?? '') ? res.headers.get('content-type') : tipoPorContenido(bytes);
    if (!tipo) return { error: 'no es una imagen', definitivo: true };
    return { bytes, tipo };
  } catch (e) {
    // Dominio que ya no existe (como telam.com.ar): no tiene sentido reintentar
    return { error: e.cause?.code ?? e.message, definitivo: e.cause?.code === 'ENOTFOUND' };
  }
}

/** Marca invisible en el cuerpo de una nota donde va una foto que todavía no se pudo copiar. */
export const marcaFoto = (url) => `<!--foto-pendiente:${encodeURIComponent(url).replace(/-/g, '%2D')}-->`;


/** Dirección de la copia de una foto en el Archivo de Internet (la versión más cercana a 2024). */
export const enArchivoDeInternet = (url) => `https://web.archive.org/web/2024id_/${url}`;
