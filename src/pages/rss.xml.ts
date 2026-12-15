import { getAllArticles, getCategory } from '../lib/news';
import { site } from '../lib/site';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function GET() {
  const items = getAllArticles()
    .slice(0, 30)
    .map((a) => {
      const link = new URL(`/nota/${a.slug}`, site.url).href;
      return `<item><title>${esc(a.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate><category>${esc(getCategory(a.category)?.name ?? '')}</category><description>${esc(a.excerpt)}</description></item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.name)}</title><link>${site.url}</link><description>${esc(site.description)}</description><language>es-ar</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
