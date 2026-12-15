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
