// Etapa 6 · Accesibilidad: contraste real (WCAG 2.2 AA), teclado y foco.
import { test, expect } from '@playwright/test';

test.beforeEach(({}, info) => test.skip(!['desktop-1440', 'mobile-375'].includes(info.project.name), 'no aplica'));

// Textos sobre la onda del hero (fondo compuesto #fcd6cc, no lo ve el DOM)
const SOBRE_ONDA = ['hero__nota-imagen', 'hero__scroll', 'hero__nota-producto'];

test('contraste de todo el texto visible', async ({ page }) => {
  await page.goto('/?static');
  await page.evaluate(() => document.fonts.ready);
  const fallos = await page.evaluate((sobreOnda) => {
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const fondo = (el) => {
      if (sobreOnda.some((c) => el.closest('.' + c))) return [252, 214, 204];
      for (let e = el; e; e = e.parentElement) {
        const c = rgb(getComputedStyle(e).backgroundColor);
        if (c.length === 3 || (c.length === 4 && c[3] > 0.9)) return c.slice(0, 3);
      }
      return [255, 241, 217];
    };
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode; const el = n.parentElement;
      // Decorativos (aria-hidden: ✦, sello, índices) no son texto para WCAG 1.4.3;
      // la cinta se evalúa aparte (crema sobre fresa, 4.59).
      if (!n.textContent.trim() || el.closest('.sr-only, .skip-link, [aria-hidden="true"]')) continue;
      const s = getComputedStyle(el);
      if (s.visibility !== 'visible' || el.getClientRects().length === 0) continue;
      const fs = parseFloat(s.fontSize), bold = parseInt(s.fontWeight) >= 700;
      const grande = fs >= 24 || (bold && fs >= 18.66);
      const min = grande ? 3 : 4.5;
      const r = ratio(rgb(s.color).slice(0, 3), fondo(el));
      if (r < min - 0.005) out.push(`${n.textContent.trim().slice(0, 28)} · ${r.toFixed(2)} < ${min} (${fs}px)`);
    }
    return [...new Set(out)];
  }, SOBRE_ONDA);
  expect(fallos).toEqual([]);
});

test('teclado: salto al contenido y foco visible', async ({ page }) => {
  await page.goto('/?static');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  const top = await page.$eval('.skip-link', (e) => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  // los siguientes Tab recorren enlaces con contorno visible
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const o = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { w: parseFloat(s.outlineWidth), st: s.outlineStyle }; });
    expect(o.st).not.toBe('none');
    expect(o.w).toBeGreaterThanOrEqual(2);
  }
});

test('idioma, título y descripción', async ({ page }) => {
  await page.goto('/?static');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page).toHaveTitle(/Fresas con Crema/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{20,}/);
});
