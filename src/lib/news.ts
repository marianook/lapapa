/**
 * Capa de acceso a contenido.
 *
 * Todo el sitio obtiene notas, secciones y autores SOLO a través de estas
 * funciones. Hoy leen el contenido de demostración (src/data/demo.ts);
 * para conectar el CMS real (por ejemplo la API REST de WordPress) alcanza
 * con reimplementarlas aquí sin tocar componentes ni páginas.
 */
import { articles, authors, categories } from '../data/demo';
import type { Article, Author, Category } from './types';
import { slugify } from './format';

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

export function getBreaking(): Article[] {
  return getAllArticles().filter((a) => a.breaking);
}

export function getLatest(limit = 8, exclude: string[] = []): Article[] {
  return getAllArticles()
    .filter((a) => !a.opinion && !exclude.includes(a.slug))
    .slice(0, limit);
}

export function getMostRead(limit = 5): Article[] {
  return [...articles].sort((a, b) => b.views - a.views).slice(0, limit);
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

export function getAllTags(): string[] {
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
export function getTrendingTopics(limit = 8): Topic[] {
  const score = new Map<string, number>();
  getAllArticles().slice(0, 20).forEach((a, i) => {
    for (const name of a.tags) {
      const slug = slugify(name);
      if (HIDDEN_TOPICS.has(slug)) continue;
      score.set(slug, (score.get(slug) ?? 0) + (20 - i) + a.views / 2000);
    }
  });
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
