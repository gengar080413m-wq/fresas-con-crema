// Etapa 5 · Movimiento: entrada, scroll, reduced motion y tolerancia a fallos.
import { test, expect } from '@playwright/test';

const ANIMADOS = '[data-enter], [data-reveal], [data-reveal-card], .hero__art > *';
const solo = (nombres) => ({}, info) => test.skip(!nombres.includes(info.project.name), 'no aplica a este ancho');

const todosVisibles = (page) => page.$$eval(ANIMADOS, (els) => els
  .filter((e) => { const s = getComputedStyle(e); return s.visibility !== 'visible' || parseFloat(s.opacity) < 0.99; })
  .map((e) => e.className || e.tagName));

const recorrer = async (page) => {
  for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 400) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(1200);
};

test.describe('Con movimiento', () => {
  test.beforeEach(solo(['desktop-1440', 'mobile-375']));

  test('entrada del hero: CTA visible antes de 1.2 s y todo visible al final', async ({ page }) => {
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await page.goto('/');
    await page.waitForTimeout(1200);
    const cta = await page.$eval('.hero__actions', (e) => parseFloat(getComputedStyle(e).opacity));
    expect(cta).toBeGreaterThan(0.5);
    await page.waitForTimeout(1200);
    const ocultos = await page.$$eval('[data-enter], .hero__art > *', (els) => els.filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99).length);
    expect(ocultos).toBe(0);
    expect(errores).toEqual([]);
  });

  test('las apariciones al hacer scroll terminan visibles', async ({ page }) => {
    await page.goto('/');
    await recorrer(page);
    expect(await todosVisibles(page)).toEqual([]);
  });

  test('sin saltos de layout (CLS)', async ({ page }) => {
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
        .observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await page.waitForTimeout(2500);
    await recorrer(page);
    expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
  });

  test('la marquesina se mueve', async ({ page }) => {
    await page.goto('/');
    const x = () => page.$eval('.cinta__pista', (e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    const a = await x(); await page.waitForTimeout(600); const b = await x();
    expect(b).toBeLessThan(a);
  });
});

test.describe('Reduced motion', () => {
  test.beforeEach(solo(['desktop-1440', 'mobile-375']));
  test.use({ reducedMotion: 'reduce' });

  test('todo visible de inmediato y sin marquesina', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(150);
    expect(await todosVisibles(page)).toEqual([]);
    expect(await page.$eval('.cinta__pista', (e) => getComputedStyle(e).animationName)).toBe('none');
  });
});

test.describe('Sin GSAP (no carga)', () => {
  test.beforeEach(solo(['desktop-1440']));

  test('el contenido sigue visible', async ({ page }) => {
    await page.route(/vendor\/gsap\//, (r) => r.abort());   // GSAP ahora es local
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(await todosVisibles(page)).toEqual([]);
  });
});
