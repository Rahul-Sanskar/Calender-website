import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');

function walkHtml(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkHtml(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

test('Built dist/ passes links, SEO metadata, canonicals, fonts, ad compliance, and accessibility checks', (t) => {
  if (!fs.existsSync(distDir)) {
    t.skip('dist/ directory not built yet');
    return;
  }

  const htmlFiles = walkHtml(distDir);
  assert.ok(htmlFiles.length >= 120, `Expected >= 120 built HTML pages, found ${htmlFiles.length}`);

  const brokenLinks = [];
  const brokenAssets = [];
  const missingMeta = [];
  const duplicateTitles = new Map();

  for (const file of htmlFiles) {
    const rel = '/' + path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
    const html = fs.readFileSync(file, 'utf8');

    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i) ||
      html.match(/<meta[^>]+content="([^"]+)"[^>]+name="description"/i);
    const canonMatch = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i);
    const noindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html);

    if (!titleMatch) missingMeta.push(`${rel}: missing <title>`);
    if (!descMatch) missingMeta.push(`${rel}: missing description`);
    if (!canonMatch || !canonMatch[1].startsWith('https://')) {
      missingMeta.push(`${rel}: invalid canonical`);
    }
    if (!/fonts\.googleapis\.com/i.test(html)) {
      missingMeta.push(`${rel}: missing Google Fonts preload`);
    }

    if (titleMatch && !noindex) {
      const title = titleMatch[1].trim();
      if (!duplicateTitles.has(title)) duplicateTitles.set(title, []);
      duplicateTitles.get(title).push(rel);
    }

    // Verify all internal links and local assets resolve inside dist/
    for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
      const target = m[1];
      if (target.startsWith('//')) continue;
      if (
        target.startsWith('/_astro/') ||
        target === '/favicon.svg' ||
        target === '/sitemap.xml' ||
        target === '/robots.txt'
      ) {
        if (!fs.existsSync(path.join(distDir, target.slice(1)))) {
          brokenAssets.push(`${rel} -> ${target}`);
        }
        continue;
      }
      const clean = target.replace(/\/$/, '');
      if (
        !fs.existsSync(path.join(distDir, clean.slice(1), 'index.html')) &&
        !fs.existsSync(path.join(distDir, clean.slice(1)))
      ) {
        brokenLinks.push(`${rel} -> ${target}`);
      }
    }

    for (const m of html.matchAll(/src="(\/[^"#?]*)/g)) {
      const target = m[1];
      if (target.startsWith('//')) continue;
      if (!fs.existsSync(path.join(distDir, target.slice(1)))) {
        brokenAssets.push(`${rel} -> src=${target}`);
      }
    }
  }

  assert.deepEqual(brokenLinks, [], 'Found broken internal links');
  assert.deepEqual(brokenAssets, [], 'Found broken local assets');
  assert.deepEqual(missingMeta, [], 'Found missing SEO metadata or font preloads');

  const dups = [...duplicateTitles.entries()].filter(([, pages]) => pages.length > 1);
  assert.deepEqual(dups, [], 'Found duplicate indexable page titles');

  // Sitemap XML integrity
  const sitemapXml = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const locs = [...sitemapXml.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 75, `Expected >= 75 sitemap URLs, got ${locs.length}`);
  for (const loc of locs) {
    const clean = loc.replace(/\/$/, '');
    assert.ok(
      fs.existsSync(path.join(distDir, clean.slice(1), 'index.html')),
      `Sitemap URL missing in dist: ${loc}`
    );
  }

  // Ad compliance: zero AdSense scripts/units on editor routes
  for (const editorRoute of ['studio/index.html', 'photo-calendar/index.html']) {
    const html = fs.readFileSync(path.join(distDir, editorRoute), 'utf8');
    assert.equal(/adsbygoogle/i.test(html), false, `${editorRoute} must never include ads`);
  }

  // Keyboard accessibility: skip link present on BaseLayout pages
  const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  assert.ok(homeHtml.includes('href="#main-content"'), 'Homepage should include skip-to-content link');
  assert.ok(homeHtml.includes('id="main-content"'), 'Homepage should include main-content landmark');

  // CDN headers file present
  assert.ok(fs.existsSync(path.join(distDir, '_headers')), 'dist/_headers must exist');
});
