import { getCollection } from 'astro:content';

// Карта сайту для Google. Нові кейси потрапляють сюди автоматично.
export async function GET({ site }) {
  const work = await getCollection('work', ({ data }) => !data.draft);
  const paths = ['/', '/services/', '/pricing/', '/work/', '/about/', '/sketch/', '/contact/', ...work.map((w) => `/work/${w.id}/`)];
  const urls = paths.map((p) => `<url><loc>${new URL(p, site)}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
}
