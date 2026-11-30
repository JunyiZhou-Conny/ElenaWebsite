// Browser test for the public website in site/: opens it in Chromium the way a visitor would and fails if something visible breaks.
// Run `npm run build` first. Needs Playwright once per computer: `npm install --no-save playwright@1.63.0 && npx playwright install chromium`.
// GitHub runs it on every pull request and before every publish (.github/workflows/publish-site.yml).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// An optional folder argument tests another build, e.g. an older copy of site/.
const root = resolve(process.argv[2] || fileURLToPath(new URL('../site/', import.meta.url)));
const pages = ['', 'works/', 'works/goodbye-yiwu/', 'contact/'];
const email = JSON.parse(await readFile(new URL('../content/elena.json', import.meta.url), 'utf8')).contact.email;

// Serve site/ the way GitHub Pages does: folders open index.html, a missing slash redirects, anything else gets 404.html.
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'};
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let file = resolve(root, '.' + decodeURIComponent(url.pathname));
  try {
    if (file !== root && !file.startsWith(root + sep)) throw new Error('outside');
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, {Location: url.pathname + '/' + url.search}); return res.end(); }
      file = resolve(file, 'index.html');
    }
    res.writeHead(200, {'Content-Type': types[extname(file)] || 'application/octet-stream'}); res.end(await readFile(file));
  } catch { res.writeHead(404, {'Content-Type': types['.html']}); res.end(await readFile(resolve(root, '404.html'))); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/`;

const desktop = {viewport: {width: 1440, height: 900}};
const phone = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true};
const browser = await chromium.launch();
const results = [];
async function check(name, fn) {
  const started = Date.now();
  try { await fn(); results.push([true, name]); console.log(`✓ ${name} (${((Date.now() - started) / 1000).toFixed(1)}s)`); }
  catch (error) { results.push([false, name]); console.log(`✗ ${name}\n    ${String(error.message).split('\n').join('\n    ')}`); }
}
const fail = message => { throw new Error(message); };
// Each new page records whether it arrived with a page-change animation, and which shared pictures or labels were still named for it while off screen.
const watchArrivals = context => context.addInitScript(() => addEventListener('pagereveal', event => {
  sessionStorage.setItem('arrival', event.viewTransition ? 'animated' : 'still');
  event.viewTransition?.ready.then(() => {
    const flying = [...document.querySelectorAll('.film-cover, .project-frame, .brand, .nav-works, .nav-contact')]
      .filter(el => { const box = el.getBoundingClientRect(); return (box.bottom < 0 || box.top > innerHeight) && getComputedStyle(el).viewTransitionName !== 'none'; })
      .map(el => el.className);
    sessionStorage.setItem('flying', flying.join(', '));
    // Pictures or labels that travel from their place on the old page to their place on the new one.
    sessionStorage.setItem('travelling', document.getAnimations().map(a => a.effect?.pseudoElement || '').filter(p => p.startsWith('::view-transition-group(') && p !== '::view-transition-group(root)').map(p => p.slice(24, -1)).join(' '));
  }, () => {});
}));
const settle = page => page.waitForLoadState('networkidle').then(() => page.waitForTimeout(400));

await check('Every page loads without errors, broken images or sideways scrolling, from small phones to large screens', async () => {
  const sizes = [['desktop', desktop], ['short laptop', {viewport: {width: 1280, height: 700}}], ['tablet', {viewport: {width: 768, height: 1024}, hasTouch: true}], ['phone', phone], ['small phone', {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true}], ['phone sideways', {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true}]];
  const problems = [], fonts = new Set();
  for (const [label, options] of sizes) {
    const context = await browser.newContext(options), page = await context.newPage();
    page.on('pageerror', e => problems.push(`${label}: script error ${e.message}`));
    page.on('console', m => m.type() === 'error' && problems.push(`${label}: console error ${m.text()}`));
    page.on('requestfailed', r => problems.push(`${label}: could not load ${r.url()}`));
    page.on('response', r => { if (r.status() >= 400) problems.push(`${label}: ${r.status()} for ${r.url()}`); if (/\/fonts\//.test(r.url())) fonts.add(new URL(r.url()).pathname); });
    for (const path of pages) {
      await page.goto(base + path, {waitUntil: 'networkidle'});
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
      await page.waitForLoadState('networkidle');
      const state = await page.evaluate(async () => {
        await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
        return {headings: document.querySelectorAll('h1').length, title: document.title, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          broken: [...document.images].filter(img => !img.naturalWidth).map(img => img.currentSrc || img.src)};
      });
      if (state.headings !== 1) problems.push(`${label} /${path}: ${state.headings} main headings instead of 1`);
      if (!state.title.includes('LeLe Films')) problems.push(`${label} /${path}: title "${state.title}"`);
      if (state.sideways > 0) problems.push(`${label} /${path}: scrolls sideways by ${state.sideways}px`);
      for (const src of state.broken) problems.push(`${label} /${path}: picture did not load ${src}`);
    }
    await context.close();
  }
  for (const font of fonts) if (!font.startsWith('/motion/fonts/')) problems.push(`loaded an original font file ${font}; Edition 04 should use its trimmed fonts`);
  if (problems.length) fail(problems.join('\n'));
});

await check('Home page: the logo and labels fit on short and sideways screens, and labels keep clear of the logo', async () => {
  const problems = [];
  for (const [width, height, whole] of [[1440, 900, true], [1280, 700, true], [1440, 760, true], [1024, 768, true], [768, 1024, true], [844, 390, false], [568, 320, false], [390, 844, true], [320, 568, false]]) {
    const page = await browser.newPage({viewport: {width, height}});
    await page.goto(base, {waitUntil: 'networkidle'});
    const m = await page.evaluate(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      const ink = s => { const range = document.createRange(); range.selectNodeContents(document.querySelector(s + ' .magnetic-inner')); return range.getBoundingClientRect(); };
      return {scroll: document.documentElement.scrollHeight - innerHeight, logo: box('.brand'), works: ink('.nav-works'), contact: ink('.nav-contact'), orange: box('.line-orange'), blue: box('.line-blue')};
    });
    const size = `${width}×${height}`;
    if (whole && m.scroll > 0) problems.push(`${size}: home page scrolls by ${m.scroll}px; it should fit the screen`);
    if (m.logo.top < 0 || m.logo.bottom > height) problems.push(`${size}: logo is cut off (${Math.round(m.logo.top)}–${Math.round(m.logo.bottom)})`);
    if (m.orange.right < m.logo.left || m.blue.left > m.logo.right) problems.push(`${size}: a bar no longer reaches the logo`);
    if (width > 600 && (m.logo.left - m.works.right < 30 || m.contact.left - m.logo.right < 30)) problems.push(`${size}: WORKS or CONTACT is within 30px of the logo`);
    if (width <= 600 && m.contact.left - m.works.right < 30) problems.push(`${size}: WORKS and CONTACT are within 30px of each other`);
    await page.close();
  }
  if (problems.length) fail(problems.join('\n'));
});

await check('Clicking through the site reaches every page, on a computer and a phone', async () => {
  for (const options of [desktop, phone]) {
    const page = await browser.newPage(options);
    await page.goto(base, {waitUntil: 'networkidle'});
    const visited = [];
    for (const selector of ['a.nav-works', 'a.project-row', 'a.nav-contact', 'a.brand']) {
      await page.locator(selector).first().click(); await settle(page); visited.push(new URL(page.url()).pathname);
    }
    await page.goBack(); await settle(page); visited.push(new URL(page.url()).pathname);
    if (visited.join(' ') !== '/works/ /works/goodbye-yiwu/ /contact/ / /contact/') fail(`went ${visited.join(' → ')}`);
    await page.close();
  }
});

await check('A link to the page already open does not flicker; links to other pages still animate', async () => {
  const context = await browser.newContext(desktop); await watchArrivals(context);
  const page = await context.newPage(), problems = [];
  const arrive = async (start, selector) => { await page.goto(base + start, {waitUntil: 'networkidle'}); await page.evaluate(() => sessionStorage.removeItem('arrival')); await page.click(selector); await settle(page); return page.evaluate(() => sessionStorage.getItem('arrival')); };
  for (const [start, selector] of [['', 'a.brand'], ['works/', 'a.nav-works'], ['contact/', 'a.nav-contact'], ['works/#main', 'a.nav-works'], ['?utm_source=instagram', 'a.brand']]) {
    const arrival = await arrive(start, selector);
    if (arrival !== 'still') problems.push(`/${start} → same page arrived ${arrival}`);
  }
  // A link to a different page should still have its short page change; otherwise the check above proves nothing.
  const control = await arrive('', 'a.nav-works');
  if (control !== 'animated') problems.push(`Home → Works arrived ${control}; this browser may not support page-change animations`);
  await context.close();
  if (problems.length) fail(problems.join('\n'));
});

await check('The home logo arrives and leaves with its orange and blue bars instead of flying on its own', async () => {
  const context = await browser.newContext(desktop); await watchArrivals(context);
  const page = await context.newPage(), problems = [];
  for (const [start, selector] of [['contact/', 'a.brand'], ['works/', 'a.brand'], ['', 'a.nav-contact'], ['', 'a.nav-works']]) {
    await page.goto(base + start, {waitUntil: 'networkidle'}); await page.evaluate(() => sessionStorage.setItem('travelling', 'not recorded'));
    await page.click(selector); await settle(page);
    const travelling = await page.evaluate(() => sessionStorage.getItem('travelling'));
    if (travelling === 'not recorded') problems.push(`/${start} → ${new URL(page.url()).pathname}: page change was not animated`);
    else if (travelling.split(' ').includes('lele-brand')) problems.push(`/${start} → ${new URL(page.url()).pathname}: the logo flies separately from the bars`);
  }
  // Between the other pages the logo is in the same place and should stay put as one shared picture.
  await page.goto(base + 'contact/', {waitUntil: 'networkidle'}); await page.click('a.nav-works'); await settle(page);
  if (!(await page.evaluate(() => sessionStorage.getItem('travelling'))).split(' ').includes('lele-brand')) problems.push('Contact → Works: the header logo no longer stays put');
  await context.close();
  if (problems.length) fail(problems.join('\n'));
});

await check('Going Back to a scrolled page does not fling the picture, logo or labels across the screen', async () => {
  for (const options of [desktop, phone]) {
    const context = await browser.newContext(options); await watchArrivals(context);
    const page = await context.newPage();
    await page.goto(base + 'works/', {waitUntil: 'networkidle'}); await page.click('a.project-row'); await settle(page);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(300);
    await page.click('.film-next a:first-child'); await settle(page);
    await page.evaluate(() => sessionStorage.setItem('flying', 'not recorded'));
    await page.goBack(); await settle(page);
    const flying = await page.evaluate(() => sessionStorage.getItem('flying'));
    if (flying) fail(`${options.isMobile ? 'phone' : 'desktop'}: off-screen elements still flew in: ${flying}`);
    await context.close();
  }
});

await check('Keyboard: "Skip to content" moves focus, and the logo shows its focus ring above the bars', async () => {
  const page = await browser.newPage(desktop), problems = [];
  for (const [path, target] of [['', 'intro'], ['works/', 'main'], ['contact/', 'main']]) {
    await page.goto(base + path, {waitUntil: 'networkidle'});
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    const focused = await page.evaluate(() => document.activeElement.id);
    if (focused !== target) problems.push(`/${path}: focus went to "${focused || 'the page'}" instead of #${target}`);
  }
  await page.goto(base, {waitUntil: 'networkidle'});
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => {
    const nav = document.querySelector('.navigation-home'), after = getComputedStyle(nav, '::after'), brand = document.querySelector('.brand').getBoundingClientRect();
    return {focused: document.activeElement.className, outline: after.outlineStyle, layer: after.zIndex, size: parseFloat(after.width), logo: brand.width};
  });
  if (ring.focused !== 'brand') problems.push(`third Tab focused "${ring.focused}" instead of the logo`);
  else if (ring.outline !== 'solid' || Number(ring.layer) <= 3 || Math.abs(ring.size - ring.logo) > 0.5) problems.push(`logo focus ring missing or misplaced (${JSON.stringify(ring)})`);
  await page.close();
  if (problems.length) fail(problems.join('\n'));
});

await check('Contact: Copy puts the email address on the clipboard and the message clears; a tapped email does not stay coloured', async () => {
  const context = await browser.newContext({...desktop, permissions: ['clipboard-read', 'clipboard-write']});
  const page = await context.newPage();
  await page.goto(base + 'contact/', {waitUntil: 'networkidle'});
  await page.click('[data-copy]'); await page.waitForTimeout(200);
  const copied = await page.evaluate(() => navigator.clipboard.readText()), status = await page.textContent('[data-copy-status]');
  if (copied !== email) fail(`clipboard holds "${copied}"`);
  if (status !== 'Email address copied.') fail(`status says "${status}"`);
  await page.waitForTimeout(2600);
  if (await page.textContent('[data-copy-status]')) fail('status message did not clear');
  await context.close();
  const touch = await browser.newPage(phone);
  await touch.goto(base + 'contact/', {waitUntil: 'networkidle'});
  await touch.evaluate(() => document.querySelector('.contact-email').addEventListener('click', e => e.preventDefault()));
  await touch.tap('.contact-email'); await touch.waitForTimeout(400);
  const colour = await touch.evaluate(() => getComputedStyle(document.querySelector('.contact-email .magnetic-inner')).color);
  if (colour !== 'rgb(17, 17, 17)') fail(`after a tap the email stays ${colour}`);
  await touch.close();
});

await check('A missing page answers "not found" with the site\'s logo and a working link home', async () => {
  const page = await browser.newPage(phone);
  const response = await page.goto(base + 'works/no-such-film/', {waitUntil: 'networkidle'});
  if (response.status() !== 404) fail(`status ${response.status()}`);
  const logo = await page.evaluate(() => document.querySelector('img')?.naturalWidth || 0);
  if (!logo) fail('logo did not load');
  await page.click('text=Go to the LeLe Films home page'); await settle(page);
  if (new URL(page.url()).pathname !== '/') fail(`link went to ${page.url()}`);
  await page.close();
});

await browser.close(); server.close();
const failed = results.filter(([ok]) => !ok).length;
console.log(failed ? `\n${failed} of ${results.length} browser checks failed.` : `\nAll ${results.length} browser checks passed.`);
process.exit(failed ? 1 : 0);
