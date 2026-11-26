// Etapa 4 · Responsive: se ejecuta en los 5 proyectos (375 → 1920).
import { test, expect } from '@playwright/test';

const cargar = async (page) => {
  await page.goto('/?static');
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
};

test('sin scroll horizontal', async ({ page }) => {
  await cargar(page);
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});

test('ningún texto se sale de la pantalla ni de su caja', async ({ page }) => {
  await cargar(page);
  const fuera = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sel = 'h1 .line > span, h2, h3, p, .btn, .nav__links a, .sabores__link, .footer__col a, .footer__logo';
    return [...document.querySelectorAll(sel)]
      .filter((e) => !e.closest('.cinta, .sr-only, .skip-link'))
      .map((e) => ({ t: e.textContent.trim().slice(0, 40), r: e.getBoundingClientRect(), o: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' }))
      .filter(({ r, o }) => r.width > 0 && (r.left < -1 || r.right > vw + 1 || o))
      .map(({ t, r }) => `${t} [${Math.round(r.left)}–${Math.round(r.right)} de ${vw}]`);
  });
  expect(fuera).toEqual([]);
});

test('titular del hero completo y legible', async ({ page }) => {
  await cargar(page);
  const lineas = await page.$$eval('.hero__title .line', (ls) => ls.map((l) => ({ w: l.firstElementChild.getBoundingClientRect().width, cw: l.getBoundingClientRect().width })));
  expect(lineas).toHaveLength(4);
  for (const l of lineas) expect(l.w).toBeLessThanOrEqual(l.cw + 1);
  const fs = await page.$eval('.hero__title', (h) => parseFloat(getComputedStyle(h).fontSize));
  expect(fs).toBeGreaterThanOrEqual(48);
});

test('texto mínimo legible y objetivos táctiles', async ({ page }, info) => {
  await cargar(page);
  const chicos = await page.evaluate(() => [...document.querySelectorAll('p, a, span, li, h2, h3')]
    .filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.sr-only, .skip-link'))
    .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 9)
    .map((e) => e.textContent.trim().slice(0, 30)));
  expect(chicos).toEqual([]);
  if (info.project.use.hasTouch) {
    const pequenos = await page.evaluate(() => [...document.querySelectorAll('a, button')]
      .filter((e) => !e.closest('.skip-link'))
      .map((e) => {
        const r = e.getBoundingClientRect();
        // Área táctil ampliada con un pseudo-elemento absoluto (inset negativo)
        const extra = Math.max(0, ...['::before', '::after'].map((p) => {
          const s = getComputedStyle(e, p);
          return s.content !== 'none' && s.position === 'absolute' ? -2 * parseFloat(s.top) || 0 : 0;
        }));
        return { t: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24), h: r.height + extra };
      })
      .filter((x) => x.h < 43.5)
      .map((x) => `${x.t} (${Math.round(x.h)}px)`));
    expect(pequenos).toEqual([]);
  }
});

test('captura de revisión', async ({ page }, info) => {
  await cargar(page);
  await page.screenshot({ path: `test-results/responsive/${info.project.name}.png`, fullPage: true });
});
