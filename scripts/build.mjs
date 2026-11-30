import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { render } from '../src/templates.mjs';
import { renderElena, elenaPages } from '../src/elena.mjs';
import { renderMotion, motionPages, sitePages, siteOrigin, icons } from '../src/motion.mjs';
const content = JSON.parse(await readFile(new URL('../content/site.json', import.meta.url), 'utf8'));
const root = new URL('../dist/', import.meta.url);
await mkdir(root, { recursive: true });
await cp(new URL('../public/', import.meta.url), root, { recursive: true });
for (const file of ['site.css','site.js']) await cp(new URL(`../src/${file}`,import.meta.url),new URL(file,root));
for (const theme of ['quiet','studio','compare']) {
 const folder = new URL(theme === 'compare' ? './' : `${theme}/`,root);
 await mkdir(folder,{recursive:true});
 await writeFile(new URL('index.html',folder),render(theme,content));
}
await writeFile(new URL('404.html',root),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found — LELE Films</title><body style="background:#161412;color:#eee;font:20px Arial;padding:10vw"><h1>This frame is missing.</h1><p><a style="color:inherit" href="/">Return to LELE Films</a></p></body></html>');
// A new URL when any Edition 04 stylesheet or script changes prevents returning visitors seeing stale CSS/JS.
const motionAssets = await Promise.all(['elena.css','motion.css','motion.js'].map(file => readFile(new URL(`../src/${file}`, import.meta.url))));
const assetVersion = createHash('sha256').update(Buffer.concat(motionAssets)).digest('hex').slice(0,12);
const elena = JSON.parse(await readFile(new URL('../content/elena.json', import.meta.url), 'utf8'));
for (const file of ['elena.css', 'elena.js']) await cp(new URL(`../src/${file}`, import.meta.url), new URL(`elena/${file}`, root));
for (const page of elenaPages) {
 const folder = new URL(page, root);
 await mkdir(folder, {recursive:true});
 await writeFile(new URL('index.html', folder), renderElena(page, elena));
}
// Edition 04 shares Elena's layout styles but brings its own trimmed fonts (in motion.css), so its copy of elena.css leaves out the original font files.
// Two faces with the same name would make the browser fetch both whenever a character such as Chinese text is in neither.
const motionBase = (await readFile(new URL('../src/elena.css', import.meta.url), 'utf8')).replace(/@font-face\{[^}]*\}\n?/g, '');
await mkdir(new URL('motion/', root), { recursive: true });
for (const file of ['motion.css','motion.js']) await cp(new URL(`../src/${file}`, import.meta.url), new URL(`motion/${file}`, root));
await writeFile(new URL('motion/elena-base.css', root), motionBase);
for (const page of motionPages) {
 const folder = new URL(page, root);
 await mkdir(folder, {recursive:true});
 await writeFile(new URL('index.html', folder), renderMotion(page, elena, {assetVersion}));
}
// site/ is the public website for lelefilms.com: Edition 04 at the root, its media and fonts, nothing from the design studies.
const site = new URL('../site/', import.meta.url);
await rm(site, {recursive:true, force:true});
await mkdir(new URL('motion/', site), {recursive:true});
await cp(new URL('../public/elena/', import.meta.url), new URL('elena/', site), {recursive:true, filter: source => !source.includes('/elena/fonts')});
// The retired sticker artwork stays in public/ as a design record but is not published.
await cp(new URL('../public/motion/', import.meta.url), new URL('motion/', site), {recursive:true, filter: source => !source.includes('/motion/stickers')});
for (const file of ['motion.css','motion.js']) await cp(new URL(`../src/${file}`, import.meta.url), new URL(`motion/${file}`, site));
await writeFile(new URL('motion/elena-base.css', site), motionBase);
for (const page of sitePages) {
 const folder = new URL(page || './', site);
 await mkdir(folder, {recursive:true});
 await writeFile(new URL('index.html', folder), renderMotion(page, elena, {site:true, assetVersion}));
}
// GitHub Pages serves 404.html at whatever address was missing, so its links start at the site root.
const fromRoot = file => `/${file}`, v = `?v=${assetVersion}`;
await writeFile(new URL('404.html', site), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><meta name="robots" content="noindex"><title>Page not found — ${elena.brand}</title>${icons(fromRoot)}<link rel="stylesheet" href="/motion/elena-base.css${v}"><link rel="stylesheet" href="/motion/motion.css${v}"></head><body class="motion-page page-missing"><main id="main" class="contact motion-contact" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px"><a class="missing-home" href="/" aria-label="${elena.brand} — Home"><img src="/motion/images/lele-logo-420.webp" width="98" height="98" alt=""></a><h1 style="font-size:inherit;font-weight:700">Page not found</h1><p style="margin:0">This page isn’t here.</p><p style="margin:0"><a class="missing-link" href="/" style="display:inline-block;padding:12px 0">Go to the ${elena.brand} home page <span aria-hidden="true">→</span></a></p></main></body></html>`);
await cp(new URL('../public/motion/icons/favicon.ico', import.meta.url), new URL('favicon.ico', site));
await writeFile(new URL('robots.txt', site), `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}sitemap.xml\n`);
await writeFile(new URL('sitemap.xml', site), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitePages.map(page => `  <url><loc>${siteOrigin}${page}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('Built LELE Films: /quiet/, /studio/, /elena/, and /motion/ in dist/; the public website in site/');
