// Ayuda de pruebas: guarda la primera línea de tiempo que crea la página
// (la entrada del hero) en window.__tlEntrada, en el momento de crearse.
// Sin esto, gsap.getTweensOf() no la encuentra si la prueba mira después de
// que termine (≈1.1 s): GSAP descarta las líneas de tiempo acabadas.
export const capturarEntrada = (page) => page.addInitScript(() => {
  let g;
  Object.defineProperty(window, 'gsap', {
    configurable: true,
    get: () => g,
    set: (v) => {
      if (v && !v.__capturado) {
        const original = v.timeline.bind(v);
        v.timeline = (...a) => { const tl = original(...a); if (!window.__tlEntrada) window.__tlEntrada = tl; return tl; };
        v.__capturado = true;
      }
      g = v;
    },
  });
});
