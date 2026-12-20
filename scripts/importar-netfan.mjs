#!/usr/bin/env node
/**
 * Importador de notas desde el sitio público actual (Netfan CMS).
 * Autorizado por el cliente. Lee solo páginas públicas, de a una por vez y
 * con pausa entre pedidos para no cargar el servidor.
 *
 * Uso:
 *   node scripts/importar-netfan.mjs            # trae las notas nuevas (hasta 100 en total)
 *   node scripts/importar-netfan.mjs --max 300  # conservar hasta 300 notas
 *
 * Resultado: src/data/netfan.json (lo lee src/lib/news.ts).
 * Las notas ya importadas no se vuelven a pedir.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const BASE = 'https://lapapa.com.ar';
const OUT = new URL('../src/data/netfan.json', import.meta.url);
const args = process.argv.slice(2);
const MAX = Number(args[args.indexOf('--max') + 1]) || 100;
const PAUSE_MS = 1000;
export const UA = 'LaPapa-Importador/1.0 (rediseño autorizado del sitio)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function get(url) {
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (intento === 3) throw e;
      await sleep(2000 * intento);
    }
  }
}

// ---------- utilidades de HTML ----------

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ntilde: 'ñ', Ntilde: 'Ñ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', uuml: 'ü', Uuml: 'Ü', iexcl: '¡', iquest: '¿', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…', deg: '°', ordm: 'º', ordf: 'ª' };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m);
/** Repara textos con doble codificación (p. ej. "TUCUMÃ\u0081N" → "TUCUMÁN"). */
const fixMojibake = (s) => {
  if (!/[ÃÂÌÍ][\u0080-\u00bf]/.test(s)) return s.normalize('NFC');
  // Se reparan solo los tramos dañados, para no tocar los caracteres que ya están bien
  return s.replace(/[\u00c2-\u00df][\u0080-\u00bf]/g, (m) => {
    const r = Buffer.from(m, 'latin1').toString('utf8');
    return r.includes('\uFFFD') ? m : r;
  }).normalize('NFC');
};
export const strip = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Devuelve el contenido interno del primer <div> cuya clase contiene `cls`. */
function innerDiv(html, cls) {
  const open = new RegExp(`<div[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'i').exec(html);
  if (!open) return '';
  let depth = 1;
  const re = /<\/?div\b[^>]*>/gi;
  re.lastIndex = open.index + open[0].length;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0][1] === '/' ? -1 : 1;
    if (depth === 0) return html.slice(open.index + open[0].length, m.index);
  }
  return '';
}

/**
 * Limpia el cuerpo: deja solo etiquetas de texto seguras, imágenes y videos de
 * YouTube. Los posts de Instagram/X se convierten en un enlace.
 */
function sanitize(raw) {
  let h = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, '');
  const blocks = [];
  const keep = (html) => `\u0000${blocks.push(html) - 1}\u0000`;

  // YouTube
  h = h.replace(/<iframe[^>]*src="(?:https?:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})[^"]*"[^>]*>(?:<\/iframe>)?/gi,
    (_, id) => keep(`<div class="embed embed--yt"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Video de YouTube" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`));
  // Instagram / X (Twitter) / TikTok embebidos → enlace
  h = h.replace(/<blockquote[^>]*class="[^"]*(instagram-media|twitter-tweet|tiktok-embed)[^"]*"[\s\S]*?<\/blockquote>/gi, (block, kind) => {
    const url = /href="(https?:\/\/[^"]+)"/i.exec(block)?.[1] ?? /cite="(https?:\/\/[^"]+)"/i.exec(block)?.[1];
    if (!url) return '';
    const red = kind.startsWith('insta') ? 'Instagram' : kind.startsWith('tik') ? 'TikTok' : 'X';
    return keep(`<p class="embed embed--link"><a href="${esc(decode(url).split('?')[0])}" target="_blank" rel="noopener">Ver publicación en ${red}</a></p>`);
  });
  // Imágenes dentro del cuerpo
  h = h.replace(/<img[^>]*>/gi, (tag) => {
    const src = /(?:data-astra-src|src)="([^"]+)"/i.exec(tag)?.[1];
    if (!src || src.startsWith('data:')) return '';
    const abs = src.startsWith('http') ? src : BASE + (src.startsWith('/') ? '' : '/') + src;
    const alt = /alt="([^"]*)"/i.exec(tag)?.[1] ?? '';
    return keep(`<img src="${esc(abs)}" alt="${esc(decode(alt))}" loading="lazy" />`);
  });
  h = h.replace(/<iframe[\s\S]*?(<\/iframe>|>)/gi, '');

  // Etiquetas permitidas (sin atributos, salvo href en <a>)
  const allowed = new Set(['p', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'br']);
  h = h.replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (m, close, tag, attrs) => {
    tag = tag.toLowerCase();
    if (tag === 'a') {
      if (close) return '</a>';
      const href = /href="([^"]+)"/i.exec(attrs)?.[1];
      if (!href || !/^https?:\/\//i.test(decode(href))) return '<a>';
      const interno = /lapapa\.com\.ar/i.test(href);
      return `<a href="${esc(decode(href))}"${interno ? '' : ' target="_blank" rel="noopener"'}>`;
    }
    if (tag === 'b') tag = 'strong';
    if (tag === 'i') tag = 'em';
    if (tag === 'h4') tag = 'h3';
    return allowed.has(tag) ? `<${close}${tag}>` : '';
  });
  h = h.replace(/<a>([\s\S]*?)<\/a>/gi, '$1');
  h = h.replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[Number(i)]);

  // Partir en bloques de primer nivel
  const out = [];
  const re = /<(p|h2|h3|blockquote|ul|ol|div|img)\b[^>]*>[\s\S]*?(?:<\/\1>|(?<=<img[^>]*>))/gi;
  let m;
  while ((m = re.exec(h))) {
    const b = m[0].trim();
    if (!strip(b) && !/<(img|iframe)/i.test(b)) continue;
    out.push(b.replace(/(<br>\s*){2,}/g, '<br>'));
  }
  return out;
}

// ---------- secciones ----------

const SECCIONES = {
  tucuman: 'Tucumán', politica: 'Política', nacionales: 'Nacionales', policiales: 'Policiales',
  actualidad: 'Actualidad', economia: 'Economía', deportes: 'Deportes', cultura: 'Cultura',
  espectaculos: 'Espectáculos', educacion: 'Educación', comunidad: 'Comunidad', ecologia: 'Ecología',
  gente: 'Gente', cine: 'Cine', gastronomia: 'Gastronomía', 'futbol-internacional': 'Fútbol internacional',
  'actividad-comunitaria': 'Actividad comunitaria', 'compromiso-social': 'Compromiso social', opinion: 'Opinión',
};
const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// ---------- parseo de una nota ----------

export function parseNota(id, html) {
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(html);
  if (!ld) return null;
  let g;
  try {
    const j = JSON.parse(ld[1]);
    g = (j['@graph'] ?? [j]).find((x) => /Article/.test(x['@type']));
  } catch {
    return null;
  }
  if (!g?.headline) return null;
  const url = g.url ?? g.mainEntityOfPage?.['@id'] ?? '';
  const slugOriginal = /\/nota\/\d+\/([^/?#]+)/.exec(url)?.[1] ?? slugify(g.headline);
  const seccionTxt = fixMojibake(decode(g.articleSection ?? 'Actualidad')).trim();
  const seccion = slugify(seccionTxt) || 'actualidad';
  const img = Array.isArray(g.image) ? g.image[0] : g.image?.url ?? g.image;
  const body = sanitize(innerDiv(html, 'astra-article-text'));
  const tags = (typeof g.keywords === 'string' ? g.keywords.split(',') : g.keywords ?? []).map((t) => t.trim()).filter(Boolean);
  return {
    id,
    slug: `${id}-${slugOriginal}`.slice(0, 120).replace(/-+$/, ''),
    url: `${BASE}/nota/${id}/${slugOriginal}`,
    title: fixMojibake(decode(g.headline)).trim(),
    excerpt: fixMojibake(decode(g.description ?? '')).trim(),
    category: seccion,
    categoryName: SECCIONES[seccion] ?? seccionTxt.charAt(0) + seccionTxt.slice(1).toLowerCase(),
    date: g.datePublished,
    image: img ? { src: img, alt: decode(g.headline).trim() } : null,
    body,
    tags,
  };
}

// ---------- programa ----------

async function ultimoId() {
  const html = await get(BASE + '/');
  const ids = [...html.matchAll(/\/nota\/(\d+)\//g)].map((m) => Number(m[1]));
  return Math.max(...ids);
}

async function main() {
  const prevTxt = existsSync(OUT) ? await readFile(OUT, 'utf8') : '{"notas":[]}';
  const prev = JSON.parse(prevTxt);
  const prevNotas = JSON.stringify(JSON.parse(prevTxt).notas);
  const conocidas = new Map(prev.notas.map((n) => [n.id, n]));
  const desde = await ultimoId();
  const hasta = Math.max(1, desde - MAX * 2);
  console.log(`Última nota publicada: ${desde}. Ya importadas: ${conocidas.size}.`);

  let nuevas = 0, faltantes = 0;
  const notas = [];
  for (let id = desde; id >= hasta && notas.length < MAX; id--) {
    if (conocidas.has(id)) { notas.push(conocidas.get(id)); continue; }
    await sleep(PAUSE_MS);
    const html = await get(`${BASE}/nota/${id}/x`);
    const nota = html && parseNota(id, html);
    if (!nota) { faltantes++; continue; }
    notas.push(nota);
    nuevas++;
    process.stdout.write(`  ${id} ${nota.categoryName.padEnd(12)} ${nota.title.slice(0, 70)}\n`);
  }

  // Reparación de textos (también sobre notas importadas antes)
  for (const n of notas) {
    n.title = fixMojibake(n.title);
    n.excerpt = fixMojibake(n.excerpt);
    n.body = n.body.map(fixMojibake);
    if (n.image) n.image.alt = fixMojibake(n.image.alt);
  }
  notas.sort((a, b) => +new Date(b.date) - +new Date(a.date));
  if (JSON.stringify(notas) === prevNotas) {
    console.log('Sin cambios: no hay notas nuevas.');
    return;
  }
  const data = { origen: BASE, actualizado: new Date().toISOString(), notas };
  await writeFile(OUT, JSON.stringify(data, null, 1) + '\n');
  console.log(`Listo: ${nuevas} nuevas, ${faltantes} números sin nota publicada, ${notas.length} en total.`);
}

// Se ejecuta solo cuando se llama directo (scripts/archivo.mjs usa parseNota)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.error('Error en la importación:', e.message);
    process.exit(1);
  });
}
