// Fase 3 · Etapa 2: presupuesto de animaciones durante el scroll.
// Taste · motion.md: «Scrolling moves nothing but the dealt moment».
import { test, expect } from '@playwright/test';

const QUIETOS = '.sabores [data-reveal], .sabores [data-reveal-card], .sabores__lista img, '
  + '.pasos [data-reveal], .pasos [data-reveal-card]';

// ¿Algún elemento de Sabores o Pasos está oculto, transparente o desplazado?
const alterados = (page) => page.$$eval(QUIETOS, (es) => es
  .filter((e) => { const c = getComputedStyle(e); return +c.opacity < 1 || c.visibility !== 'visible' || c.transform !== 'none'; })
  .map((e) => e.className.split(' ')[0] || e.tagName));

test('Sabores y Pasos: visibles y quietos desde el primer fotograma y durante todo el scroll', async ({ page }) => {
  await page.goto('/');
  expect(await alterados(page)).toEqual([]);                  // al cargar, sin esperar
  const H = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < H; y += 250) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(40);
    expect(await alterados(page), `scroll ${y}`).toEqual([]);
  }
});

test('ningún tween ni ScrollTrigger apunta a Sabores o Pasos', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.ScrollTrigger);
  await page.waitForTimeout(800);
  const r = await page.evaluate((sel) => ({
    tweens: [...document.querySelectorAll(sel)].filter((e) => gsap.getTweensOf(e).length).length,
    triggers: ScrollTrigger.getAll().filter((s) => s.trigger?.closest?.('.sabores, .pasos')).length,
  }), QUIETOS);
  expect(r).toEqual({ tweens: 0, triggers: 0 });
});

test('presupuesto de ScrollTriggers: 1 del hero + 2 de Esencia + 2 de Cierre, como máximo', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.ScrollTrigger);
  await page.waitForTimeout(800);
  const por = await page.evaluate(() => {
    const r = {};
    for (const s of ScrollTrigger.getAll()) { const k = s.trigger?.closest?.('section')?.className.split(' ')[0] || 'otro'; r[k] = (r[k] || 0) + 1; }
    return r;
  });
  expect(por.hero).toBe(1);
  expect(Object.keys(por).filter((k) => !['hero', 'esencia', 'cierre'].includes(k))).toEqual([]);
  expect(Object.values(por).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(5);
});

test('un solo recálculo manual de ScrollTrigger al cargar (sin listener duplicado de «load»)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'basta con un ancho');
  await page.addInitScript(() => {
    window.__manual = 0;
    let st;
    Object.defineProperty(window, 'ScrollTrigger', {
      configurable: true, get: () => st,
      set: (v) => {
        if (v && !v.__envuelto) { const o = v.refresh.bind(v); v.refresh = (...a) => { window.__manual++; return o(...a); }; v.__envuelto = true; }
        st = v;
      },
    });
  });
  await page.goto('/');
  await page.waitForFunction(() => [...document.fonts].some((f) => f.family.includes('Fraunces') && f.status === 'loaded'));
  await page.waitForTimeout(1500);
  // El único recálculo propio es el de las fuentes; los de DOMContentLoaded y load los hace ScrollTrigger solo.
  expect(await page.evaluate(() => window.__manual)).toBeLessThanOrEqual(1);
});

test('con GSAP bloqueado, Sabores y Pasos siguen visibles y quietos', async ({ page }, info) => {
  test.skip(!['desktop-1440', 'mobile-375'].includes(info.project.name), 'basta con dos anchos');
  await page.route(/vendor\/gsap\//, (r) => r.abort());
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await page.waitForTimeout(300);
  expect(await alterados(page)).toEqual([]);
});
