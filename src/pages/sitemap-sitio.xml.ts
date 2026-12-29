/**
 * Mapa del sitio (parte armada con el sitio): portada, secciones, temas y las notas
 * que trae el sitio. Las ~23.000 notas viejas van en /sitemap-archivo-N.xml, que arma
 * el worker desde la base del archivo. El índice de todo es /sitemap.xml (worker).
 */
import { getAllArticles, getCategories, getTopics } from '../lib/news';
import { site } from '../lib/site';

const url = (ruta: string, lastmod?: string) =>
  `<url><loc>${new URL(ruta, site.url).href}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ''}</url>`;

export function GET() {
  const urls = [
    url('/'),
    url('/dolar-hoy'),
    url('/contacto'),
    ...getCategories().map((c) => url(`/seccion/${c.slug}`)),
    ...getTopics().map((t) => url(`/tema/${t.slug}`)),
    ...getAllArticles().map((a) => url(`/nota/${a.slug}`, a.date)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
