import type { APIRoute } from 'astro';
import { MONTH_SLUGS } from '../lib/calendar/dateEngine';
import { COUNTRY_MARKETS } from '../lib/seo/countryMarkets';

interface SitemapEntry {
  path: string;
  changefreq: 'weekly' | 'monthly';
  priority: string;
}

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() ?? 'https://daypress.app').replace(/\/$/, '');
  const lastmod = '2026-12-12';

  const entries: SitemapEntry[] = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/studio/', changefreq: 'weekly', priority: '0.95' },
    { path: '/templates/', changefreq: 'weekly', priority: '0.95' },
    { path: '/printable-calendar/', changefreq: 'weekly', priority: '0.95' },
    { path: '/photo-calendar/', changefreq: 'weekly', priority: '0.95' },
    { path: '/calendar/', changefreq: 'weekly', priority: '0.9' },
    { path: '/builder/', changefreq: 'monthly', priority: '0.9' },
    { path: '/blank-calendar/', changefreq: 'monthly', priority: '0.9' },
    { path: '/birthday-calendar/', changefreq: 'monthly', priority: '0.9' },
    { path: '/academic-calendar/', changefreq: 'monthly', priority: '0.9' },
    { path: '/fiscal-calendar/', changefreq: 'monthly', priority: '0.9' },
    { path: '/weekly-planner/', changefreq: 'monthly', priority: '0.9' },
    { path: '/habit-tracker/', changefreq: 'monthly', priority: '0.9' },
    { path: '/custom-planner/', changefreq: 'monthly', priority: '0.9' },
    { path: '/holiday-calendar/', changefreq: 'monthly', priority: '0.9' },
    { path: '/excel-calendar/', changefreq: 'monthly', priority: '0.85' },
    { path: '/staff-schedule/', changefreq: 'monthly', priority: '0.85' },
    { path: '/guides/how-to-print-calendars/', changefreq: 'monthly', priority: '0.8' },
    { path: '/es/', changefreq: 'monthly', priority: '0.8' },
  ];

  // Country-specific holiday & calendar hubs (US, UK, CA, AU, IN, ES, DE, FR)
  for (const c of COUNTRY_MARKETS) {
    entries.push({
      path: `/holiday-calendar/${c.slug}/`,
      changefreq: 'monthly',
      priority: '0.85',
    });
  }

  // High-intent year & canonical descriptive month-slug routes (2025–2028 only — zero empty future bloat)
  for (let year = 2025; year <= 2028; year++) {
    entries.push({
      path: `/calendar/${year}/`,
      changefreq: 'monthly',
      priority: year === 2026 || year === 2027 ? '0.9' : '0.75',
    });
    for (const slug of MONTH_SLUGS.en) {
      entries.push({
        path: `/calendar/${year}/${slug}/`,
        changefreq: 'monthly',
        priority: year === 2026 || year === 2027 ? '0.8' : '0.65',
      });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${base}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
