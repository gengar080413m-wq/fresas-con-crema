// Etapa 3 · Fidelidad a Figma a 1440 px: posición y alto de cada sección.
// La comparación píxel a píxel completa está en tools/compare.mjs.
import { test, expect } from '@playwright/test';

const FIGMA = [
  ['.nav', 0, 112], ['.hero', 112, 878], ['.cinta', 990, 82], ['.sabores', 1072, 864],
  ['.esencia', 1936, 672], ['.pasos', 2608, 370], ['.cierre', 2978, 466], ['body > footer', 3444, 284],
];

test('secciones en la misma posición y alto que en Figma', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'solo a 1440');
  await page.goto('/?static');
  await page.evaluate(() => document.fonts.ready);
  for (const [sel, y, h] of FIGMA) {
    const r = await page.$eval(sel, (e) => { const b = e.getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; });
    expect(Math.abs(r.y - y), `${sel} y`).toBeLessThanOrEqual(1);
    expect(Math.abs(r.h - h), `${sel} alto`).toBeLessThanOrEqual(1);
  }
});
