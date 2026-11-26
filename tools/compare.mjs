// Compara la página a 1440 px con la captura de Figma, sección por sección.
// Genera test-results/compare/{web,diff}-<seccion>.png y una tabla con el
// porcentaje de píxeles distintos y el desfase de altura.
// Uso: node tools/compare.mjs   (requiere el servidor: npm run serve)
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const URL_BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const OUT = new URL('../test-results/compare/', import.meta.url);
await mkdir(OUT, { recursive: true });

// Secciones del frame 3:2 (y y alto en Figma)
const secciones = [
  ['nav', '.nav', 0, 112], ['hero', '.hero', 112, 878], ['cinta', '.cinta', 990, 82],
  ['sabores', '.sabores', 1072, 864], ['esencia', '.esencia', 1936, 672], ['pasos', '.pasos', 2608, 370],
  ['cierre', '.cierre', 2978, 466], ['footer', 'body > footer', 3444, 284],
];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
await page.goto(URL_BASE + '?static', { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  await document.fonts.ready;
  // Las fotos usan loading="lazy": se fuerzan para la captura completa.
  const imgs = [...document.images];
  imgs.forEach((i) => { i.loading = 'eager'; });
  await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
});
const web = await page.screenshot({ fullPage: true });
const ref = await readFile(new URL('../reference/figma-desktop-1440.png', import.meta.url));
const cajas = await page.evaluate((s) => s.map(([n, sel]) => {
  const r = document.querySelector(sel).getBoundingClientRect();
  return { n, y: Math.round(r.top + scrollY), h: Math.round(r.height) };
}), secciones);

const res = await page.evaluate(async ({ web, ref, secciones, cajas }) => {
  const load = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); return i; };
  const [W, R] = await Promise.all([load(web), load(ref)]);
  const out = [];
  for (const [i, [n, , fy, fh]] of secciones.entries()) {
    const { y, h } = cajas[i];
    const H = Math.max(fh, h);
    const c = (img, sy) => { const cv = new OffscreenCanvas(1440, H); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1440, H); x.drawImage(img, 0, sy, 1440, H, 0, 0, 1440, H); return x.getImageData(0, 0, 1440, H); };
    const a = c(W, y), b = c(R, fy);
    const d = new ImageData(1440, H); let diff = 0;
    for (let p = 0; p < a.data.length; p += 4) {
      const dl = Math.abs(a.data[p] - b.data[p]) + Math.abs(a.data[p + 1] - b.data[p + 1]) + Math.abs(a.data[p + 2] - b.data[p + 2]);
      const on = dl > 60; if (on) diff++;
      const g = (b.data[p] + b.data[p + 1] + b.data[p + 2]) / 3;
      d.data[p] = on ? 255 : g * 0.35 + 160; d.data[p + 1] = on ? 0 : g * 0.35 + 160; d.data[p + 2] = on ? 80 : g * 0.35 + 160; d.data[p + 3] = 255;
    }
    const enc = async (img) => { const cv = new OffscreenCanvas(1440, H); cv.getContext('2d').putImageData(img, 0, 0); const bl = await cv.convertToBlob(); const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s); };
    out.push({ n, figmaH: fh, webH: h, pct: (diff / (1440 * H) * 100).toFixed(2), diff: await enc(d), web: await enc(a) });
  }
  return out;
}, { web: web.toString('base64'), ref: ref.toString('base64'), secciones, cajas });

console.log('sección   alto Figma  alto web  píxeles distintos');
for (const r of res) {
  await writeFile(new URL(`diff-${r.n}.png`, OUT), Buffer.from(r.diff, 'base64'));
  await writeFile(new URL(`web-${r.n}.png`, OUT), Buffer.from(r.web, 'base64'));
  console.log(`${r.n.padEnd(9)} ${String(r.figmaH).padStart(10)} ${String(r.webH).padStart(9)} ${r.pct.padStart(10)} %`);
}
await writeFile(new URL('web-full.png', OUT), web);
await browser.close();
