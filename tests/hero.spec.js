// Fase 3 · Etapa 1: entrada del hero y parallax sutil.
import { test, expect } from '@playwright/test';
import { capturarEntrada } from './captura-entrada.js';

const solo = (nombres) => ({}, info) => test.skip(!nombres.includes(info.project.name), 'no aplica a este ancho');
const GSAP = /vendor\/gsap\//;

// Posición vertical de cada pieza respecto al propio hero
const relativas = (page) => page.evaluate(() => {
  const hero = document.querySelector('.hero').getBoundingClientRect().top;
  const y = (q) => document.querySelector(q).getBoundingClientRect().top - hero;
  return {
    halo: y('.hero__halo'), orbita: y('.hero__orbita'), destello: y('.hero__destello'),
    vaso: y('.hero__producto'), sello: y('.sello'), titulo: y('.hero__title'), bajada: y('.hero__lead'),
    boton: y('.btn--hero'), onda: y('.hero__onda'), nota: y('.hero__nota-producto'),
  };
});

/* --- Entrada --------------------------------------------------------------- */
test.describe('Entrada del hero', () => {
  test.beforeEach(solo(['desktop-1440', 'mobile-375']));

  test('el vaso nunca se oculta ni se funde (visible desde el primer fotograma)', async ({ page }) => {
    await page.addInitScript(() => {
      window.__vaso = [];
      const medir = () => {
        const v = document.querySelector('.hero__producto');
        if (v) {
          let o = 1; for (let e = v; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
          window.__vaso.push({ o, vis: getComputedStyle(v).visibility });
        }
        if (performance.now() < 2500) requestAnimationFrame(medir);
      };
      requestAnimationFrame(medir);
    });
    await page.goto('/');
    await page.waitForTimeout(2600);
    const m = await page.evaluate(() => window.__vaso);
    // Con la máquina cargada, Chrome sin ventana puede pintar un solo fotograma
    expect(m.length).toBeGreaterThanOrEqual(1);
    expect(m.filter((x) => x.o < 1 || x.vis !== 'visible')).toEqual([]);
  });

  test('el vaso está visible en el segundo 0 de la entrada (comprobación determinista)', async ({ page }) => {
    await capturarEntrada(page);
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__fccAnimStarted);
    const o = await page.evaluate(() => {
      const tl = window.__tlEntrada && !window.__tlEntrada.scrollTrigger ? window.__tlEntrada : null;
      tl?.pause(0);
      let op = 1; for (let e = document.querySelector('.hero__producto'); e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      tl?.progress(1);
      return op;
    });
    expect(o).toBe(1);
  });

  test('cada palabra empieza entera bajo su máscara y termina en su sitio', async ({ page }) => {
    await capturarEntrada(page);
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__fccAnimStarted);
    // Se congela la línea de tiempo en su segundo 0 para medir el estado inicial real
    const tapadas = await page.evaluate(() => {
      const tl = (window.__tlEntrada && !window.__tlEntrada.scrollTrigger ? window.__tlEntrada : null);
      if (!tl) return null;
      tl.pause(0);
      const ok = [...document.querySelectorAll('.hero__title .line')].every((l) => {
        const a = l.getBoundingClientRect(), w = l.firstElementChild.getBoundingClientRect();
        return w.top >= a.bottom - 1;           // la palabra arranca entera por debajo de su línea
      });
      tl.progress(1);                           // estado final (también si GSAP ya la había descartado)
      return ok;
    });
    test.skip(tapadas === null, 'GSAP llegó después de 700 ms: se usó el respaldo CSS (cubierto en otra prueba)');
    expect(tapadas).toBe(true);
    await page.waitForTimeout(1500);
    const finales = await page.$$eval('.hero__title .line > span', (ws) => ws.map((w) => getComputedStyle(w).transform));
    for (const t of finales) expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(t);
  });

  test('una sola curva sin rebote y duración ≈ 1.1 s', async ({ page }) => {
    await capturarEntrada(page);
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__fccAnimStarted);
    const info = await page.evaluate(() => {
      const tl = (window.__tlEntrada && !window.__tlEntrada.scrollTrigger ? window.__tlEntrada : null);
      if (!tl) return null;
      const eases = new Set(tl.getChildren(false, true, false).map((t) => t.vars.ease || tl.vars.defaults.ease));
      return { dur: tl.duration(), eases: [...eases] };
    });
    test.skip(!info, 'GSAP llegó después de 700 ms: se usó el respaldo CSS');
    expect(info.eases).toEqual(['power4.out']);
    expect(info.dur).toBeGreaterThan(1.0);
    expect(info.dur).toBeLessThanOrEqual(1.2);
  });

  test('el arte entra como un bloque: ninguna pieza se anima por su cuenta', async ({ page }) => {
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__fccAnimStarted);
    const sueltas = await page.evaluate(() => ['.hero__halo', '.hero__orbita', '.hero__producto', '.sello', '.hero__destello', '.hero__nota-producto']
      .filter((q) => gsap.getTweensOf(q).some((t) => !t.scrollTrigger && !t.parent?.scrollTrigger)));
    expect(sueltas).toEqual([]);
  });

  test('al terminar, todo queda en su sitio y sin estilos en línea (hover y press funcionan)', async ({ page }) => {
    // posiciones de referencia sin animación
    await page.goto('/?static');
    const ref = await page.$$eval('.hero__eyebrow, .hero__title .line > span, .hero__lead, .btn--hero, .link-underline, .hero__art',
      (es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
    await page.goto('/');
    await page.waitForTimeout(2600);
    const r = await page.$$eval('.hero__eyebrow, .hero__title, .hero__title .line > span, .hero__lead, .hero__actions, .btn--hero, .link-underline, .hero__art',
      (es) => es.map((e) => e.getAttribute('style') || ''));
    expect(r.filter((s) => s !== '')).toEqual([]);
    const fin = await page.$$eval('.hero__eyebrow, .hero__title .line > span, .hero__lead, .btn--hero, .link-underline, .hero__art',
      (es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(fin).toEqual(ref);
  });

  test('respaldo: con GSAP bloqueado, palabras visibles y arte asentado', async ({ page }) => {
    await page.route(GSAP, (r) => r.abort());
    await page.goto('/');
    await page.waitForTimeout(1700);
    const r = await page.evaluate(() => ({
      palabras: [...document.querySelectorAll('[data-enter]')].map((e) => +getComputedStyle(e).opacity),
      arte: getComputedStyle(document.querySelector('.hero__art')).transform,
    }));
    for (const o of r.palabras) expect(o).toBe(1);
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(r.arte);
  });
});

/* --- Parallax ---------------------------------------------------------------- */
test.describe('Parallax del hero', () => {
  test.beforeEach(solo(['desktop-1440', 'laptop-1280', 'tablet-768', 'mobile-375']));

  test('solo se mueven halo, órbita y destello, con la profundidad correcta', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    const base = await relativas(page);
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(1000);
    const r = await relativas(page);
    const d = Object.fromEntries(Object.keys(r).map((k) => [k, r[k] - base[k]]));
    // estáticos
    for (const k of ['vaso', 'sello', 'titulo', 'bajada', 'boton', 'onda', 'nota']) expect(Math.abs(d[k]), k).toBeLessThan(0.5);
    // profundidad: el lejano se queda más atrás, el cercano va por delante
    expect(d.halo).toBeGreaterThan(d.orbita);
    expect(d.orbita).toBeGreaterThan(0);
    expect(d.destello).toBeLessThan(0);
    // distancias discretas (máximo 45 px desktop, 40 % en compacto)
    const max = info.project.name.includes('375') || info.project.name.includes('768') ? 18 : 45;
    for (const k of ['halo', 'orbita', 'destello']) expect(Math.abs(d[k]), k).toBeLessThanOrEqual(max);
  });

  test('un único ScrollTrigger para el hero', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    const n = await page.evaluate(() => ScrollTrigger.getAll().filter((s) => s.trigger?.classList?.contains('hero')).length);
    expect(n).toBe(1);
  });

  // Se mide desde que las fuentes están listas: el cambio de fuente (font swap)
  // ya movía el texto antes de esta etapa, también sin animación (pendiente de la etapa 5).
  test('sin CLS causado por la entrada ni el parallax', async ({ page }) => {
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
        .observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/', { waitUntil: 'commit' });
    // document.fonts.ready se resuelve antes de pedir las fuentes: se espera a
    // que Fraunces esté realmente cargada, se deja pasar su reflujo y se pone a 0.
    await page.waitForFunction(() => [...document.fonts].some((f) => f.family.includes('Fraunces') && f.status === 'loaded'));
    await page.waitForTimeout(150);
    await page.evaluate(() => { window.__cls = 0; });
    await page.waitForTimeout(1800);
    for (let y = 0; y <= 1000; y += 100) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(50); }
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.01);
  });

  test.describe('con movimiento reducido', () => {
    test.use({ reducedMotion: 'reduce' });
    test('sin parallax ni entrada', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(600);
      const base = await relativas(page);
      await page.evaluate(() => window.scrollTo(0, 500));
      await page.waitForTimeout(600);
      const r = await relativas(page);
      for (const k of Object.keys(r)) expect(Math.abs(r[k] - base[k]), k).toBeLessThan(0.5);
      const n = await page.evaluate(() => ScrollTrigger.getAll().filter((s) => s.trigger?.classList?.contains('hero')).length);
      expect(n).toBe(0);
    });
  });
});
