import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const ssrDir = path.join(rootDir, 'dist-ssr');

// Contribution grid: the ghchart endpoint serves parsable SVG rects
// (fill + data-score + data-date), so the client can render the grid from
// data with theme tokens instead of filtering the image. Runtime fetch is
// not an option (no CORS headers), so this runs at build time in Node.
// Any failure skips the embed and the client falls back to the image.
const GH_USER = '23-74173-cpu';
const FILL_LEVEL = {
  '#eeeeee': 0,
  '#c6e48b': 1,
  '#7bc96f': 2,
  '#239a3b': 3,
  '#196127': 4,
};

async function fetchChartData() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://ghchart.rshah.org/${GH_USER}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'jedv-portfolio-prerender' },
    });
    if (!response.ok) throw new Error(`ghchart HTTP ${response.status}`);
    const svg = await response.text();
    const cells = [];
    for (const match of svg.matchAll(/<rect[^>]*>/g)) {
      const tag = match[0];
      const attr = (name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];
      const x = Number(attr('x'));
      const y = Number(attr('y'));
      const date = attr('data-date');
      const score = Number(attr('data-score'));
      const fill = (tag.match(/fill:(#[0-9a-fA-F]{6})/) || [])[1];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !date || !fill) continue;
      const col = Math.round((x - 27) / 12);
      const row = Math.round((y - 20) / 12);
      if (col < 0 || row < 0 || row > 6) continue;
      let level = FILL_LEVEL[fill.toLowerCase()];
      if (level === undefined) {
        level = score <= 0 ? 0 : score <= 1 ? 1 : score <= 4 ? 2 : score <= 8 ? 3 : 4;
      }
      cells.push([col, row, level, date, Number.isFinite(score) ? score : 0]);
    }
    if (cells.length === 0) throw new Error('ghchart parsed zero cells');
    const dates = cells.map((cell) => cell[3]).sort();
    const total = cells.reduce((sum, cell) => sum + cell[4], 0);
    return { total, start: dates[0], end: dates[dates.length - 1], cells };
  } finally {
    clearTimeout(timer);
  }
}

const mod = await import(path.join(ssrDir, 'entry-server.js'));

const indexPath = path.join(distDir, 'index.html');
const template = readFileSync(indexPath, 'utf8');
if (!template.includes('<div id="root"></div>')) {
  throw new Error('prerender: root div not found in dist/index.html');
}

const escapeAttr = (value) => value
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const replaceOrThrow = (source, pattern, replacement, label) => {
  if (!pattern.test(source)) throw new Error(`prerender: missing ${label} tag`);
  return source.replace(pattern, replacement);
};

// Replace the per-page head tags and root markup. The template keeps the
// shared OG image and JSON-LD graph; route-specific metadata and the
// CreativeWork JSON-LD are added here so crawlers see them before hydration.
function injectPage(source, meta, bodyHtml) {
  let out = source;
  out = replaceOrThrow(out, /<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(meta.title)}</title>`, 'title');
  out = replaceOrThrow(out, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeAttr(meta.description)}" />`, 'description');
  out = replaceOrThrow(out, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${escapeAttr(meta.canonical)}" />`, 'canonical');
  out = replaceOrThrow(out, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeAttr(meta.ogTitle)}" />`, 'og:title');
  out = replaceOrThrow(out, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escapeAttr(meta.ogDescription)}" />`, 'og:description');
  out = replaceOrThrow(out, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${escapeAttr(meta.canonical)}" />`, 'og:url');
  out = replaceOrThrow(out, /<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${escapeAttr(meta.ogType)}" />`, 'og:type');
  out = replaceOrThrow(out, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${escapeAttr(meta.ogTitle)}" />`, 'twitter:title');
  out = replaceOrThrow(out, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${escapeAttr(meta.ogDescription)}" />`, 'twitter:description');
  if (meta.jsonLd) {
    const jsonLd = `<script type="application/ld+json" data-route-jsonld>${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`;
    out = out.replace('</head>', `${jsonLd}</head>`);
  }
  return out.replace('<div id="root"></div>', bodyHtml);
}

const homeHtml = mod.render('/');
if (typeof homeHtml !== 'string' || !homeHtml.includes('HILOM EHR')) {
  throw new Error('prerender: SSR output missing expected content');
}

let chartTag = '';
try {
  const data = await fetchChartData();
  chartTag = `<script id="gh-data" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  console.log(`prerender: embedded ${data.cells.length} contribution cells`);
} catch (error) {
  console.log(`prerender: chart embed skipped (${error.message || error})`);
}

const homeMeta = mod.getRouteMeta('/');
writeFileSync(indexPath, injectPage(template, homeMeta, `${chartTag}<div id="root">${homeHtml}</div>`));
console.log(`prerender: injected ${homeHtml.length} chars into dist/index.html`);

for (const pathname of mod.caseStudyPaths) {
  const meta = mod.getRouteMeta(pathname);
  const caseHtml = mod.render(pathname);
  if (typeof caseHtml !== 'string' || !caseHtml.includes('case-study')) {
    throw new Error(`prerender: SSR output missing case-study content for ${pathname}`);
  }
  const routeDir = path.join(distDir, pathname.replace(/^\//, ''));
  mkdirSync(routeDir, { recursive: true });
  writeFileSync(path.join(routeDir, 'index.html'), injectPage(template, meta, `<div id="root">${caseHtml}</div>`));
  console.log(`prerender: injected ${caseHtml.length} chars into dist${pathname}/index.html`);
}

rmSync(ssrDir, { recursive: true, force: true });
