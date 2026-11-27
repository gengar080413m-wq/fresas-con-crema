// Fase 3 · Etapa 3: los dos momentos (Taste · moments.md).
import { test, expect } from '@playwright/test';

const solo = (n) => ({}, info) => test.skip(!n.includes(info.project.name), 'no aplica a este ancho');
const lum = (rgb) => { const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const irA = async (page, sel, frac) => {
  await page.evaluate(([s, f]) => { const t = document.querySelector(s).getBoundingClientRect().top + scrollY; window.scrollTo(0, t - innerHeight * f); }, [sel, frac]);
  await page.waitForTimeout(400);
};

test.describe('Momentos', () => {
  test.beforeEach(solo(['desktop-1440', 'tablet-768', 'mobile-375']));

  test('Esencia: la foto parte gris y termina como en Figma; el texto no se mueve', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    const antes = await page.$eval('.esencia__media img', (i) => getComputedStyle(i).filter);
    expect(antes).toContain('grayscale(1)');
    await irA(page, '.esencia__media', 0.5);
    await page.waitForTimeout(1900);
    const r = await page.evaluate(() => ({
      filtro: getComputedStyle(document.querySelector('.esencia__media img')).filter,
      attr: document.querySelector('.esencia__media').hasAttribute('data-revela'),
      texto: [...document.querySelectorAll('.esencia__copy *')].filter((e) => { const c = getComputedStyle(e); return +c.opacity < 1 || c.transform !== 'none'; }).length,
    }));
    expect(r).toEqual({ filtro: 'none', attr: false, texto: 0 });
  });

  test('Cierre: las palabras se encienden con el scroll, de forma reversible y legible', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1200);
    const original = await page.$eval('.cierre__title', (h) => h.textContent);
    const colores = () => page.$$eval('.cierre__palabra', (ws) => ws.map((w) => getComputedStyle(w).color));
    const fondo = await page.$eval('.cierre', (s) => getComputedStyle(s).backgroundColor);
    expect(await page.$$eval('.cierre__palabra', (w) => w.length)).toBe(5);
    expect(await page.$eval('.cierre__title', (h) => h.textContent)).toBe(original);   // mismo texto
    await irA(page, '.cierre', 0.95);                                                   // llegando
    const inicio = await colores();
    await irA(page, '.cierre', 0.1);                                                    // ya dentro
    const fin = await colores();
    await irA(page, '.cierre', 0.95);                                                   // de vuelta arriba
    const vuelta = await colores();
    expect(new Set(fin).size).toBe(1);                                                  // todas encendidas
    expect(contraste(fin[0], fondo)).toBeGreaterThanOrEqual(4.5);
    for (const c of [...inicio, ...vuelta]) expect(contraste(c, fondo)).toBeGreaterThanOrEqual(3); // texto grande
    expect(vuelta).toEqual(inicio);                                                     // reversible
    expect(inicio).not.toEqual(fin);
  });

  test('solo 3 ScrollTriggers: parallax, Esencia y Cierre', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1200);
    const n = await page.evaluate(() => ScrollTrigger.getAll().map((s) => s.trigger?.closest?.('section')?.className.split(' ')[0]).sort());
    expect(n).toEqual(['cierre', 'esencia', 'hero']);
  });

  test.describe('sin movimiento', () => {
    test.use({ reducedMotion: 'reduce' });
    test('movimiento reducido: foto y titular tal cual', async ({ page }) => {
      await page.goto('/');
      await irA(page, '.cierre', 0.5);
      const r = await page.evaluate(() => ({
        filtro: getComputedStyle(document.querySelector('.esencia__media img')).filter,
        palabras: document.querySelectorAll('.cierre__palabra').length,
      }));
      expect(r).toEqual({ filtro: 'none', palabras: 0 });
    });
  });

  test('GSAP bloqueado: foto y titular tal cual', async ({ page }) => {
    await page.route(/vendor\/gsap\//, (r) => r.abort());
    await page.goto('/');
    await irA(page, '.esencia__media', 0.5);
    const r = await page.evaluate(() => ({
      filtro: getComputedStyle(document.querySelector('.esencia__media img')).filter,
      palabras: document.querySelectorAll('.cierre__palabra').length,
    }));
    expect(r).toEqual({ filtro: 'none', palabras: 0 });
  });
});
