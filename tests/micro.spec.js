// Fase 3 · Etapa 4: microinteracciones (Taste · motion.md, hover layer).
import { test, expect } from '@playwright/test';

const estado = (page, sel) => page.$eval(sel, (e) => ({
  bg: getComputedStyle(e).backgroundColor,
  tf: getComputedStyle(e).transform,
  linea: getComputedStyle(e, '::after').transform,
}));

test('botón: sube 1 px al pasar, baja 1 px y escala .985 al pulsar', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'puntero fino');
  await page.goto('/?static');
  const reposo = await estado(page, '.btn--hero');
  await page.hover('.btn--hero'); await page.waitForTimeout(250);
  const hover = await estado(page, '.btn--hero');
  await page.mouse.down(); await page.waitForTimeout(150);
  const press = await estado(page, '.btn--hero');
  await page.mouse.up();
  expect(hover.tf).toBe('matrix(1, 0, 0, 1, 0, -1)');
  expect(hover.bg).not.toBe(reposo.bg);
  expect(press.tf).toBe('matrix(0.985, 0, 0, 0.985, 0, 1)');
});

test('enlaces: el subrayado se dibuja al pasar y con el foco de teclado', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'puntero fino');
  await page.goto('/?static');
  for (const sel of ['.nav__links a', '.footer__col--explora a', '.sabores__link']) {
    const objetivo = sel === '.sabores__link' ? '.sabores__link .m-link' : sel;
    expect(await page.$eval(objetivo, (e) => getComputedStyle(e, '::after').transform)).toBe('matrix(0, 0, 0, 1, 0, 0)');
    await page.hover(sel); await page.waitForTimeout(250);
    expect(await page.$eval(objetivo, (e) => getComputedStyle(e, '::after').transform), sel).toBe('matrix(1, 0, 0, 1, 0, 0)');
    await page.mouse.move(2, 2);
  }
  await page.focus('.nav__links a');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');   // foco visible de teclado
  await page.waitForTimeout(250);                                             // la línea se dibuja en 150 ms
  const foco = await page.evaluate(() => ({ linea: getComputedStyle(document.activeElement, '::after').transform, anillo: getComputedStyle(document.activeElement).outlineStyle }));
  expect(foco).toEqual({ linea: 'matrix(1, 0, 0, 1, 0, 0)', anillo: 'solid' });
});

test('táctil: sin estados de hover pegados', async ({ page }, info) => {
  test.skip(!info.project.use.isMobile, 'solo un dispositivo táctil real (hover: none); el perfil de 768 emula puntero fino');
  await page.goto('/?static');
  // Los enlaces sin destino llevan aria-disabled: se toca por coordenadas
  const b = await page.locator('.btn--hero').boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(250);
  // Sin hover pegado: el botón no queda elevado (−1 px); un residuo de la
  // transición del press (≈0) es normal.
  const y = await page.$eval('.btn--hero', (e) => { const t = getComputedStyle(e).transform; return t === 'none' ? 0 : new DOMMatrixReadOnly(t).f; });
  expect(Math.abs(y)).toBeLessThan(0.5);
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('cambia el color, nada se desplaza', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'puntero fino');
    await page.goto('/?static');
    await page.hover('.btn--hero'); await page.waitForTimeout(200);
    const r = await estado(page, '.btn--hero');
    expect(r.tf).toBe('none');
    expect(await page.$eval('.btn--hero .btn__arrow', (e) => getComputedStyle(e).transform)).toBe('none');
  });
});

test('320 px: sin scroll horizontal ni texto fuera de la pantalla', async ({ browser }, info) => {
  test.skip(info.project.name !== 'mobile-375', 'una vez');
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  await page.goto('/?static');
  const r = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    fuera: [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, footer p, footer a')]
      .filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); })
      .filter((e) => !e.closest('.cinta, .sr-only')).map((e) => e.textContent.trim().slice(0, 30)),
  }));
  expect(r.sw).toBeLessThanOrEqual(r.cw);
  expect(r.fuera).toEqual([]);
  await page.close();
});
