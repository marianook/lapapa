/**
 * Capa de acceso a contenido.
 *
 * Todo el sitio obtiene notas, secciones y autores SOLO a través de estas
 * funciones. Si existe src/data/netfan.json (notas reales importadas con
 * scripts/importar-netfan.mjs) se usan esas; si no, el contenido de
 * demostración de src/data/demo.ts. Cuando haya un panel propio, alcanza con
 * reimplementar este archivo sin tocar componentes ni páginas.
 */
import * as demo from '../data/demo';
import type { Article, Author, Category } from './types';
import { slugify } from './format';
import { MENU, normalizar, nombreDeSeccion, seccionDeNota } from './secciones.mjs';

interface NetfanNota {
  id: number; slug: string; url: string; title: string; excerpt: string;
  category: string; categoryName: string; date: string;
  image: { src: string; alt: string } | null; body: string[]; tags: string[];
}

// ---------- Notas del panel propio (Payload) ----------
// Al compilar, si existe la variable PANEL_URL, se traen las notas publicadas del panel.
const PANEL_URL = (process.env.PANEL_URL ?? import.meta.env.PANEL_URL ?? '').replace(/\/$/, '');

interface PanelNota {
  id: number | string; numero: number; slug: string; titulo: string; volanta?: string; bajada: string;
  seccion?: { slug: string; nombre: string; descripcion?: string } | string | null;
  foto?: { url?: string; alt?: string; credito?: string; sizes?: Record<string, { url?: string | null }> } | null;
  epigrafe?: string; cuerpoHtml?: string; temas?: string[]; fechaPublicacion?: string; createdAt: string;
  destacada?: boolean; ultimoMomento?: boolean; firmaPublica?: { nombre: string; cargo: string };
}

async function traerDelPanel<T>(ruta: string): Promise<T | null> {
  if (!PANEL_URL) return null;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(PANEL_URL + ruta, { signal: AbortSignal.timeout(15000) });
      if (r.ok) return (await r.json()) as T;
    } catch {}
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
  }
  console.warn(`[panel] No se pudo leer ${ruta}; el sitio se arma sin esos datos.`);
  return null;
}

const ahora = Date.now();
const panelNotas: PanelNota[] =
  (await traerDelPanel<{ docs: PanelNota[] }>('/api/notas?where[_status][equals]=published&depth=1&limit=300&sort=-fechaPublicacion'))?.docs
    ?.filter((n) => +new Date(n.fechaPublicacion ?? n.createdAt) <= ahora) ?? [];
const panelPortada = await traerDelPanel<{ temasDelDia?: string[] }>('/api/globals/portada');

const absoluta = (u?: string | null) => (u ? (u.startsWith('/') ? PANEL_URL + u : u) : undefined);

function fromPanel(n: PanelNota): Article {
  const sec = typeof n.seccion === 'object' && n.seccion ? n.seccion : null;
  const foto = n.foto ?? null;
  return {
    slug: `${n.numero}/${n.slug}`,
    title: n.titulo,
    kicker: n.volanta || undefined,
    excerpt: n.bajada,
    category: sec?.slug ? normalizar(sec.slug) : 'actualidad',
    author: 'redaccion',
    byline: { name: n.firmaPublica?.nombre ?? 'Redacción La Papa', role: n.firmaPublica?.cargo || 'Redacción' },
    date: n.fechaPublicacion ?? n.createdAt,
    image: foto?.url
      ? { src: absoluta(foto.sizes?.grande?.url ?? foto.sizes?.tarjeta?.url ?? foto.url), alt: foto.alt || n.titulo, caption: n.epigrafe || undefined, credit: foto.credito || undefined }
      : { alt: n.titulo, caption: n.epigrafe || undefined },
    // Las fotos del texto vienen con dirección del panel (/api/media/...): se completan.
    body: n.cuerpoHtml ? [n.cuerpoHtml.replace(/href="\/api\/archivos\/file\//g, 'href="/documentos/').replace(/(src|href)="\/api\//g, `$1="${PANEL_URL}/api/`)] : [],
    tags: n.temas ?? [],
    featured: Boolean(n.destacada),
    breaking: Boolean(n.ultimoMomento),
    views: 0,
  };
}

// ---------- Publicidades del panel ----------
/**
 * Las imágenes y los clics de los avisos pasan por el propio sitio (/i/… y /ir/…,
 * ver worker/index.ts) con una dirección neutra: los bloqueadores de anuncios
 * (uBlock, AdBlock, Brave) frenan direcciones como «/300x250-…» o «/publicidades/…»
 * y el aviso no se veía.
 */
const neutra = (prefijo: string, u?: string) => (u ? `/${prefijo}/${Buffer.from(u).toString('base64url')}` : undefined);
export interface Aviso {
  id: string; ubicaciones: string[]; tipo: 'imagen' | 'codigo';
  img?: string; imgCel?: string; alt: string; clic?: string; codigo?: string;
  desde?: string | null; hasta?: string | null; peso: number;
}
interface PanelAviso {
  id: number | string; nombre: string; anunciante?: string; ubicaciones?: string[]; tipo?: 'imagen' | 'codigo';
  imagen?: { url?: string; alt?: string } | null; imagenCelular?: { url?: string } | null; enlace?: string; codigo?: string;
  desde?: string | null; hasta?: string | null; peso?: number;
}
/** Avisos activos y no vencidos. El navegador elige cuál mostrar según las fechas y la frecuencia. */
export const avisos: Aviso[] =
  ((await traerDelPanel<{ docs: PanelAviso[] }>('/api/publicidades?where[activa][equals]=true&depth=1&limit=100'))?.docs ?? [])
    .filter((a) => !a.hasta || +new Date(a.hasta) > ahora)
    .filter((a) => (a.tipo === 'codigo' ? Boolean(a.codigo) : Boolean(a.imagen?.url)))
    .map((a) => ({
      id: String(a.id),
      ubicaciones: a.ubicaciones ?? [],
      tipo: a.tipo === 'codigo' ? 'codigo' : 'imagen',
      img: neutra('i', absoluta(a.imagen?.url)),
      imgCel: neutra('i', absoluta(a.imagenCelular?.url)),
      alt: a.imagen?.alt || a.anunciante || a.nombre,
      clic: a.enlace ? neutra('ir', `${PANEL_URL}/api/publicidades/${a.id}/clic`) : undefined,
      codigo: a.tipo === 'codigo' ? a.codigo : undefined,
      desde: a.desde ?? null,
      hasta: a.hasta ?? null,
      peso: Math.max(1, Math.min(10, a.peso ?? 1)),
    }));

/**
 * ¿Hay algún aviso cargado para este lugar? Si no hay, el espacio no se muestra
 * (salvo en la vista previa, donde se ven todos los lugares para revisar el diseño).
 */
/**
 * Lugares sin aviso: no se muestra nada; el espacio aparece recién cuando hay un aviso cargado.
 * Con MOSTRAR_LUGARES_VACIOS=1 (variable de compilación) se ve el espacio reservado «Publicidad».
 */
export const OCULTAR_LUGARES_VACIOS = (process.env.MOSTRAR_LUGARES_VACIOS ?? import.meta.env.MOSTRAR_LUGARES_VACIOS) !== '1';
/** Solo para la vista previa: marca todos los lugares numerados, como con ?lugares. */
export const MARCAR_LUGARES = (process.env.MARCAR_LUGARES ?? import.meta.env.MARCAR_LUGARES) === '1';
export const hayAvisos = (lugar: string) => !OCULTAR_LUGARES_VACIOS || avisos.some((a) => a.ubicaciones.includes(lugar));

/** Bloques de la columna derecha, en orden (se eligen en el panel: Publicidad › Columna derecha). */
export interface BloqueColumna { tipo: 'aviso-caja' | 'aviso-vertical' | 'masLeido' | 'dolar' | 'html'; titulo?: string | null; codigo?: string | null }
const COLUMNA_INICIAL: BloqueColumna[] = [{ tipo: 'aviso-caja' }, { tipo: 'masLeido' }, { tipo: 'aviso-vertical' }];
const panelColumna = await traerDelPanel<{ bloques?: BloqueColumna[] | null; updatedAt?: string }>('/api/globals/columna?depth=0');
// Si la columna nunca se guardó en el panel, se usa la de siempre
export const columna: BloqueColumna[] = panelColumna?.updatedAt && Array.isArray(panelColumna.bloques) ? panelColumna.bloques : COLUMNA_INICIAL;

/** true cuando hay notas cargadas desde el panel propio. */
export const usingPanel = panelNotas.length > 0;

const importadas = Object.values(
  import.meta.glob<{ notas: NetfanNota[] }>('../data/netfan.json', { eager: true, import: 'default' }),
)[0]?.notas ?? [];

/** true cuando el sitio muestra notas reales del diario. */
export const usingRealContent = importadas.length > 0 || usingPanel;

/** Sección del menú de cada nota importada de lapapa.com.ar (ver src/lib/secciones.mjs). */
function seccionDe(n: NetfanNota): { slug: string; name: string } {
  const slug = seccionDeNota(n);
  return { slug, name: nombreDeSeccion(slug) };
}

function fromNetfan(n: NetfanNota, i: number, recientes: number): Article {
  return {
    slug: `${n.id}/${n.url.split('/').pop()}`,
    title: n.title,
    excerpt: n.excerpt,
    category: seccionDe(n).slug,
    author: 'redaccion',
    date: n.date,
    image: n.image ? { src: n.image.src, alt: n.image.alt } : { alt: n.title },
    body: n.body,
    tags: n.tags,
    featured: i < 4,
    // "Último momento": lo publicado en las últimas 3 horas respecto de la nota más nueva
    breaking: i < 3 && +new Date(n.date) >= recientes,
    views: 0,
  };
}

const articles: Article[] = usingRealContent
  ? (() => {
      const orden = [...importadas].sort((a, b) => +new Date(b.date) - +new Date(a.date));
      const limite = orden.length ? +new Date(orden[0].date) - 3 * 3600_000 : 0;
      const deNetfan = orden.map((n, i) => fromNetfan(n, i, limite));
      const delPanel = panelNotas.map(fromPanel);
      // Si el panel tiene notas destacadas, mandan en la portada
      if (delPanel.some((a) => a.featured)) deNetfan.forEach((a) => (a.featured = false));
      return [...delPanel, ...deNetfan];
    })()
  : demo.articles;

const categories: Category[] = usingRealContent
  ? (() => {
      // Siempre las del menú (aunque todavía no tengan notas) y, después, cualquier otra que tenga notas
      const extra = new Map<string, string>();
      const sumar = (slug: string, name: string) => { if (!MENU.some((c) => c.slug === slug)) extra.set(slug, name); };
      importadas.forEach((n) => { const sec = seccionDe(n); sumar(sec.slug, sec.name); });
      panelNotas.forEach((n) => { if (typeof n.seccion === 'object' && n.seccion) sumar(normalizar(n.seccion.slug), n.seccion.nombre); });
      return [...MENU, ...[...extra.entries()].map(([slug, name]) => ({ slug, name, description: `Noticias de ${name}.` }))];
    })()
  : demo.categories;

/** Secciones que van en el menú (y en el pie). */
const menu: Category[] = usingRealContent ? MENU : demo.categories;

const authors: Author[] = demo.authors;

const byDateDesc = (a: Article, b: Article) => +new Date(b.date) - +new Date(a.date);

export function getAllArticles(): Article[] {
  return [...articles].sort(byDateDesc);
}

export function getArticle(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}

export function getCategories(): Category[] {
  return categories;
}

export function getMenu(): Category[] {
  return menu;
}

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

export function getAuthor(slug: string): Author {
  return authors.find((a) => a.slug === slug) ?? { slug, name: 'Redacción La Papa', role: 'Redacción' };
}

export function getByCategory(slug: string, limit?: number): Article[] {
  const list = getAllArticles().filter((a) => a.category === slug);
  return limit ? list.slice(0, limit) : list;
}

export function getFeatured(): Article[] {
  return getAllArticles().filter((a) => a.featured && !a.opinion);
}

/** "Último momento" vence solo: a las 2 horas de publicada la nota sale de la cinta y pierde la etiqueta. */
export const VENCE_ULTIMO_MOMENTO = 2 * 60 * 60 * 1000;
/** La última nota tildada se queda en la cinta hasta que se tilde otra, con un tope de 24 horas. */
export const VENCE_ULTIMA_DE_LA_CINTA = 24 * 60 * 60 * 1000;

/** La nota tildada más reciente (la que se queda en la cinta hasta 24 horas). */
const ultimaTildada = () => getAllArticles().find((a) => a.breaking)?.slug;
/** Cuándo vence: la etiqueta de la tarjeta dura lo mismo que la nota en la cinta. */
export const venceUltimoMomento = (a: Pick<Article, 'date' | 'slug'>) =>
  +new Date(a.date) + (a.slug === ultimaTildada() ? VENCE_ULTIMA_DE_LA_CINTA : VENCE_ULTIMO_MOMENTO);
export const esUltimoMomento = (a: Pick<Article, 'breaking' | 'date' | 'slug'>) => Boolean(a.breaking) && venceUltimoMomento(a) > Date.now();

/** Notas de la cinta roja, cada una con el momento en que sale de la cinta. */
export function getBreaking(): { article: Article; vence: number }[] {
  const tildadas = getAllArticles().filter((a) => a.breaking);
  const ahora = Date.now();
  return tildadas
    .map((a) => ({ article: a, vence: venceUltimoMomento(a) }))
    .filter((c) => c.vence > ahora);
}

export function getLatest(limit = 8, exclude: string[] = []): Article[] {
  return getAllArticles()
    .filter((a) => !a.opinion && !exclude.includes(a.slug))
    .slice(0, limit);
}

/** true si hay datos de lecturas para armar "Lo más leído". */
export const hasViews = articles.some((a) => a.views > 0);

/** Lo más leído; sin datos de lecturas, devuelve notas recientes que no estén en la portada principal. */
export function getMostRead(limit = 5): Article[] {
  if (!hasViews) return getAllArticles().filter((a) => !a.featured).slice(10, 10 + limit);
  return [...articles].sort((a, b) => b.views - a.views).slice(0, limit);
}

/** Secciones con al menos `min` notas, en el orden del menú. */
export function getSectionsWithArticles(min = 1): Category[] {
  return categories.filter((c) => articles.filter((a) => a.category === c.slug).length >= min);
}

export function getOpinion(limit = 3): Article[] {
  return getAllArticles().filter((a) => a.opinion).slice(0, limit);
}

export function getRelated(article: Article, limit = 3): Article[] {
  const score = (a: Article) =>
    (a.category === article.category ? 2 : 0) + a.tags.filter((t) => article.tags.includes(t)).length;
  return getAllArticles()
    .filter((a) => a.slug !== article.slug)
    .sort((a, b) => score(b) - score(a) || byDateDesc(a, b))
    .slice(0, limit);
}

export function getAllTagsList(): string[] {
  return [...new Set(articles.flatMap((a) => a.tags))];
}

// ---------- Temas (salen de las etiquetas de cada nota) ----------

export interface Topic {
  slug: string;
  name: string;
  count: number;
}

/** Temas que no se muestran como página propia (son genéricos). */
const HIDDEN_TOPICS = new Set(['opinion']);

export function getTopics(): Topic[] {
  const map = new Map<string, Topic>();
  for (const a of articles) {
    for (const name of a.tags) {
      const slug = slugify(name);
      if (HIDDEN_TOPICS.has(slug)) continue;
      const t = map.get(slug) ?? { slug, name, count: 0 };
      t.count++;
      map.set(slug, t);
    }
  }
  return [...map.values()];
}

export function getTopic(slug: string): Topic | undefined {
  return getTopics().find((t) => t.slug === slug);
}

export function topicSlug(name: string): string | undefined {
  const slug = slugify(name);
  return HIDDEN_TOPICS.has(slug) ? undefined : slug;
}

export function getByTopic(slug: string): Article[] {
  return getAllArticles().filter((a) => a.tags.some((t) => slugify(t) === slug));
}

/**
 * Temas del día: los más presentes en las notas recientes y más leídas.
 * Cuando haya CMS, la redacción podrá fijarlos a mano.
 */
const MINIMO_NOTAS_POR_TEMA = 2;

export function getTrendingTopics(limit = 8): Topic[] {
  // Si la redacción eligió los temas a mano en el panel, se usan esos
  const elegidos = (panelPortada?.temasDelDia ?? []).map((t) => getTopic(slugify(t))).filter(Boolean) as Topic[];
  if (elegidos.length) return elegidos.slice(0, limit);

  // Automáticos: solo los temas que se repiten en al menos 2 de las últimas 20 notas
  const score = new Map<string, number>();
  const notas = new Map<string, number>();
  getAllArticles().slice(0, 20).forEach((a, i) => {
    for (const slug of new Set(a.tags.map(slugify))) {
      if (HIDDEN_TOPICS.has(slug)) continue;
      score.set(slug, (score.get(slug) ?? 0) + (20 - i) + a.views / 2000);
      notas.set(slug, (notas.get(slug) ?? 0) + 1);
    }
  });
  for (const [slug, n] of notas) if (n < MINIMO_NOTAS_POR_TEMA) score.delete(slug);
  const topics = getTopics();
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([slug]) => topics.find((t) => t.slug === slug)!);
}

export function getRelatedTopics(slug: string, limit = 6): Topic[] {
  const counts = new Map<string, number>();
  for (const a of getByTopic(slug)) {
    for (const name of a.tags) {
      const s = slugify(name);
      if (s !== slug && !HIDDEN_TOPICS.has(s)) counts.set(s, (counts.get(s) ?? 0) + 1);
    }
  }
  const topics = getTopics();
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([s]) => topics.find((t) => t.slug === s)!);
}
