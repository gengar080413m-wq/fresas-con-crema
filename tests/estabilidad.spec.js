// Fase 2 · Etapa 1: carga segura de GSAP, control de la cinta e interlineado.
import { test, expect } from '@playwright/test';
import { capturarEntrada } from './captura-entrada.js';

const GSAP = /vendor\/gsap\//;
const HERO = '[data-enter], .hero__art > *';
const ocultos = (page, sel) => page.$$eval(sel, (els) => els
  .filter((e) => { const s = getComputedStyle(e); return s.visibility !== 'visible' || parseFloat(s.opacity) < 0.99; })
  .map((e) => e.className || e.tagName));
const posCinta = (page) => page.$eval('.cinta__pista', (e) => new DOMMatrix(getComputedStyle(e).transform).m41);
const solo = (nombres) => ({}, info) => test.skip(!nombres.includes(info.project.name), 'no aplica a este ancho');

/* --- #1 · Carga de GSAP ------------------------------------------------------ */
test.describe('#1 Carga de GSAP', () => {
  test.beforeEach(solo(['desktop-1440', 'mobile-375']));

  test('GSAP se sirve localmente, sin CDN', async ({ page }) => {
    const externos = [];
    page.on('request', (r) => /cdn\.jsdelivr|unpkg|cdnjs/.test(r.url()) && externos.push(r.url()));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(externos).toEqual([]);
    expect(await page.evaluate(() => typeof window.gsap)).toBe('object');
  });

  // Garantía del respaldo (fase 3): un GSAP lento no deja el hero vacío. El
  // temporizador (700 ms desde el primer fotograma + 400 ms de fundido) tiene que
  // mostrar las palabras POR SÍ SOLO, antes de que GSAP llegue (aquí, a los 3 s).
  // No se exige una hora exacta: con la máquina cargada el navegador retrasa sus
  // temporizadores (medido: 0.95–2.3 s). El tiempo real queda anotado en la prueba.
  test('GSAP lento (3 s): el respaldo muestra el hero antes de que llegue GSAP y no vuelve a ocultarlo', async ({ page }, info) => {
    await page.route(GSAP, async (r) => { await new Promise((s) => setTimeout(s, 3000)); await r.continue(); });
    // La página anota, fotograma a fotograma, cuándo pasa a «anim-off» (respaldo)
    // y cuándo llega GSAP: así no depende de cuándo mire la prueba.
    await page.addInitScript(() => {
      const t = window.__t = {};
      const mirar = (n) => {
        t.fp ??= n;
        if (!t.off && document.documentElement.classList.contains('anim-off')) t.off = n;
        if (!t.gsap && window.gsap) t.gsap = n;
        if (!t.off || !t.gsap) requestAnimationFrame(mirar);
      };
      requestAnimationFrame(mirar);
    });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction((sel) => [...document.querySelectorAll(sel)]
      .every((e) => { const c = getComputedStyle(e); return c.visibility === 'visible' && +c.opacity >= 0.99; }), HERO, { timeout: 6000 });
    await page.waitForFunction(() => window.__t.gsap, null, { timeout: 8000 });
    const t = await page.evaluate(() => window.__t);
    info.annotations.push({ type: 'respaldo', description: `respaldo a los ${Math.round(t.off - t.fp)} ms; GSAP a los ${Math.round(t.gsap - t.fp)} ms` });
    expect(t.off, 'el respaldo no se activó').toBeTruthy();
    expect(t.off, 'el respaldo debe activarse antes de que llegue GSAP').toBeLessThan(t.gsap);
    expect(await ocultos(page, HERO)).toEqual([]);
    await expect(page.locator('html')).toHaveClass(/anim-off/);
    // GSAP llega tarde: la entrada se omite y nada desaparece
    await page.waitForFunction(() => window.gsap, null, { timeout: 8000 });
    await page.waitForTimeout(300);
    expect(await ocultos(page, HERO)).toEqual([]);
  });

  test('GSAP no carga: todo el contenido visible, también al hacer scroll', async ({ page }) => {
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await page.route(GSAP, (r) => r.abort());
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(await ocultos(page, HERO)).toEqual([]);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    expect(await ocultos(page, '[data-reveal], [data-reveal-card]')).toEqual([]);
    expect(errores).toEqual([]);
  });

  test('GSAP a tiempo: el hero se anima (empieza oculto y termina visible)', async ({ page }) => {
    await capturarEntrada(page);
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__fccAnimStarted);
    // Fase 3: los botones entran uno a uno. Se congela la entrada en su segundo 0
    // y se mide la opacidad efectiva del botón (incluidos sus contenedores).
    const inicio = await page.evaluate(() => {
      const tl = (window.__tlEntrada && !window.__tlEntrada.scrollTrigger ? window.__tlEntrada : null);
      if (!tl) return null;                         // GSAP llegó tarde: respaldo CSS
      tl.pause(0);
      let o = 1; for (let e = document.querySelector('.btn--hero'); e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
      tl.progress(1);
      return o;
    });
    test.skip(inicio === null, 'GSAP llegó después de 700 ms: se usó el respaldo CSS (otra prueba lo cubre)');
    expect(inicio).toBeLessThan(1);
    await page.waitForTimeout(2200);
    expect(await ocultos(page, HERO)).toEqual([]);
  });

  test('sin JavaScript todo es visible', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await ocultos(page, `${HERO}, [data-reveal], [data-reveal-card]`)).toEqual([]);
    await expect(page.locator('.cinta__control')).toBeHidden();
    await ctx.close();
  });
});

/* --- #2 · Control de la cinta (WCAG 2.2.2) ----------------------------------- */
test.describe('#2 Control de la cinta', () => {
  test('botón visible, con nombre accesible y área táctil ≥ 44 px', async ({ page }) => {
    await page.goto('/');
    const btn = page.getByRole('button', { name: 'Pausar la cinta' });
    await expect(btn).toBeVisible();
    const area = await btn.evaluate((b) => { const r = b.getBoundingClientRect(); const a = getComputedStyle(b, '::after'); return r.height - 2 * parseFloat(a.top); });
    expect(area).toBeGreaterThanOrEqual(44);
    // dentro de la cinta y sin salirse de la pantalla
    const [c, b] = await Promise.all([page.locator('.cinta').boundingBox(), btn.boundingBox()]);
    expect(b.y).toBeGreaterThanOrEqual(c.y);
    expect(b.y + b.height).toBeLessThanOrEqual(c.y + c.height);
    expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('pausa y reanuda con el ratón o el dedo', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('.cinta__control');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-label', 'Reanudar la cinta');
    await page.mouse.move(0, 0);                       // fuera de la cinta: sin pausa por hover
    const a = await posCinta(page); await page.waitForTimeout(500); const b = await posCinta(page);
    expect(Math.abs(b - a)).toBeLessThan(0.5);         // detenida
    await btn.click();
    await expect(btn).toHaveAttribute('aria-label', 'Pausar la cinta');
    await page.mouse.move(0, 0);
    const c = await posCinta(page); await page.waitForTimeout(500); const d = await posCinta(page);
    expect(d).toBeLessThan(c);                         // en movimiento
  });

  test('funciona con teclado (Tab + Enter / Espacio) y con foco visible', async ({ page }, info) => {
    test.skip(info.project.use.isMobile, 'teclado físico: solo escritorio y tablet');
    await page.goto('/');
    const btn = page.locator('.cinta__control');
    await btn.focus();
    const o = await btn.evaluate((e) => getComputedStyle(e).outlineStyle);
    expect(o).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(btn).toHaveAttribute('aria-label', 'Reanudar la cinta');
    await page.keyboard.press('Space');
    await expect(btn).toHaveAttribute('aria-label', 'Pausar la cinta');
    // alcanzable con Tab en el orden natural (justo después de los enlaces del hero)
    await page.locator('.hero__scroll').focus();
    await page.keyboard.press('Tab');
    await expect(btn).toBeFocused();
  });

  test.describe('con reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('no hay movimiento ni botón', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('.cinta__control')).toBeHidden();
      expect(await page.$eval('.cinta__pista', (e) => getComputedStyle(e).animationName)).toBe('none');
    });
  });
});

/* --- #3 · Interlineado de antetítulos ---------------------------------------- */
test('#3 todos los antetítulos con el mismo interlineado legible', async ({ page }) => {
  await page.goto('/?static');
  const lh = await page.$$eval('.eyebrow', (els) => els.map((e) => ({ c: e.className, lh: parseFloat(getComputedStyle(e).lineHeight), fs: parseFloat(getComputedStyle(e).fontSize) })));
  for (const { c, lh: l, fs } of lh) expect(l, c).toBeGreaterThanOrEqual(fs * 1.2);
  const valores = new Set(lh.map((x) => Math.round(x.lh)));
  expect(valores.size, [...valores].join(', ')).toBe(1);   // todos iguales en cada ancho
});
