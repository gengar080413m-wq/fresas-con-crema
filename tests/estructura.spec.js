// Etapa 2 · Estructura semántica, recursos y enlaces.
import { test, expect } from '@playwright/test';

test.describe('Estructura', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'Basta con un ancho'));

  test('sin errores de consola ni recursos rotos', async ({ page }) => {
    const errores = [];
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('response', (r) => r.status() >= 400 && errores.push(`${r.status()} ${r.url()}`));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(errores).toEqual([]);
  });

  test('jerarquía de títulos y landmarks', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    const niveles = await page.$$eval('h1,h2,h3', (hs) => hs.map((h) => Number(h.tagName[1])));
    for (let i = 1; i < niveles.length; i++) expect(niveles[i] - niveles[i - 1]).toBeLessThanOrEqual(1);
    await expect(page.locator('header.nav')).toHaveCount(1);
    await expect(page.locator('main#contenido')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
    await expect(page.locator('body > footer')).toHaveCount(1);
  });

  test('imágenes con alt y archivos reales', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const imgs = await page.$$eval('img', (is) => is.map((i) => ({ src: i.currentSrc || i.src, alt: i.getAttribute('alt'), ok: i.complete && i.naturalWidth > 0 })));
    for (const i of imgs) {
      expect(i.alt, i.src).not.toBeNull();
      // las fotos (no decorativas) deben describirse
      if (/\/img\//.test(i.src)) expect(i.alt.length, i.src).toBeGreaterThan(10);
    }
    // ninguna referencia temporal de Figma
    expect(await page.content()).not.toContain('figma.com/api');
  });

  test('anclas internas apuntan a secciones existentes', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.$$eval('a[href^="#"]:not([href="#"])', (as) => as.map((a) => a.getAttribute('href')));
    for (const h of hrefs) await expect(page.locator(h), h).toHaveCount(1);
  });

  test('placeholders de enlaces preparados y sin salto', async ({ page }) => {
    await page.goto('/');
    const ph = page.locator('a[data-link]');
    expect(await ph.count()).toBeGreaterThanOrEqual(6);
    for (const a of await ph.all()) {
      await expect(a).toHaveAttribute('href', '#');
      await expect(a).toHaveAttribute('aria-disabled', 'true');
    }
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.locator('.sabores__link').dispatchEvent('click');
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  });
});
