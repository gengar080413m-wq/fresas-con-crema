/* ==========================================================================
   Fresas con Crema · animaciones (GSAP 3.15.1 + ScrollTrigger, servidos
   localmente desde vendor/gsap/)

   Decisiones (Emil Kowalski · animations.dev y skill gsap):
   - Página de marketing: la entrada del hero puede ser más larga (≈1.4 s en
     total), pero el CTA aparece antes de 1 s y nunca bloquea la acción.
   - Entradas con ease-out (expo/power3); nada empieza en scale(0).
   - Solo transform y opacity: sin saltos de layout.
   - Todo dentro de gsap.matchMedia: con reduced motion se muestra el estado
     final, sin movimiento.

   Mejora progresiva (auditoría #1):
   - El contenido es visible por defecto. Solo el hero espera a GSAP, y como
     máximo 1.2 s (temporizador en el <head>).
   - Si GSAP llega a tiempo («anim-pending»), se hace la entrada del hero.
     Si llega tarde («anim-off»), la entrada se omite: nunca se vuelve a
     ocultar algo que la persona ya está viendo.
   - Las apariciones al hacer scroll solo se preparan para bloques que siguen
     fuera de la pantalla, así que también funcionan si GSAP llegó tarde.
   - Si GSAP no carga, no pasa nada: el contenido ya está visible.
   ========================================================================== */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.classList.contains('js')) return;            // ?static o sin JS

  // ¿Llegamos antes del límite de 1.2 s? Decidirlo ANTES de cancelar el temporizador.
  const aTiempo = root.classList.contains('anim-pending');
  clearTimeout(window.__fccAnimTimeout);

  const mostrarTodo = () => { root.classList.remove('anim-pending'); root.classList.add('anim-off'); };
  if (!window.gsap || !window.ScrollTrigger) { mostrarTodo(); return; }   // GSAP no cargó

  gsap.registerPlugin(ScrollTrigger);

  // Un bloque «sigue fuera de pantalla» si su borde superior está por debajo
  // del punto de disparo (85 % de la altura de la ventana).
  const fueraDePantalla = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.85;

  let entradaHecha = false;   // la entrada del hero ocurre una sola vez (no al redimensionar)
  const mm = gsap.matchMedia();

  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
    compact: '(max-width: 1023px)',
  }, (ctx) => {
    const { reduce, compact } = ctx.conditions;

    if (reduce) { mostrarTodo(); return; }                // estado final, sin movimiento

    /* --- Hero: entrada coreografiada (solo si GSAP llegó a tiempo) ---------- */
    if (aTiempo && !entradaHecha) {
      entradaHecha = true;
      // Los .from() se aplican al crearse (immediateRender): ocultan cada pieza
      // en el mismo fotograma en que se quita «anim-pending». Sin parpadeo.
      gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } })
        .from('.hero__eyebrow', { y: 12, autoAlpha: 0, duration: 0.7 }, 0)
        .from('.hero__title .line > span', { yPercent: 105, stagger: 0.08, duration: 1 }, 0.05)
        .from('.hero__halo', { scale: 0.92, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1.2 }, 0.1)
        .from('.hero__orbita', { rotation: -10, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1.4 }, 0.15)
        .from('.hero__producto', { y: compact ? 30 : 48, autoAlpha: 0, duration: 1.2 }, 0.2)
        .from('.hero__lead', { y: 16, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.45)
        .from('.hero__actions', { y: 16, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.55)
        .from('.sello', { scale: 0.6, rotation: -20, autoAlpha: 0, duration: 0.7, ease: 'back.out(1.6)' }, 0.75)
        .from('.hero__destello', { scale: 0.5, rotation: -45, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.8)
        .from('.hero__nota-producto', { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 0.95);
    }
    root.classList.remove('anim-pending');

    /* --- Apariciones al hacer scroll (solo bloques aún no vistos) ------------ */
    const aparecer = (targets, trigger, extra = {}) => {
      if (!fueraDePantalla(trigger)) return;              // ya visible: no tocar
      gsap.fromTo(targets,
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08,
          scrollTrigger: { trigger, start: 'top 85%', once: true }, ...extra });
    };

    gsap.utils.toArray('main > section:not(.hero)').forEach((sec) => {
      const txt = sec.querySelectorAll('[data-reveal]');
      if (txt.length) aparecer(txt, sec);
    });

    // Tarjetas: en desktop entran juntas con escalonado; en compacto, una a una
    gsap.utils.toArray('.sabores__lista, .pasos__lista').forEach((lista) => {
      const items = lista.querySelectorAll('[data-reveal-card]');
      if (compact) items.forEach((it) => aparecer(it, it, { y: 32 }));
      else aparecer(items, lista, { y: 32, stagger: 0.1 });
    });

    // Foto de Esencia: ligero acercamiento (la imagen, no el marco)
    const esencia = document.querySelector('.esencia');
    if (fueraDePantalla(esencia)) {
      gsap.from('.esencia__media img', {
        scale: 1.06, duration: 1.4, ease: 'power3.out',
        scrollTrigger: { trigger: esencia, start: 'top 80%', once: true },
      });
    }

    // Acento del cierre: el ✦ gira una vez al entrar
    const cierre = document.querySelector('.cierre');
    if (fueraDePantalla(cierre)) {
      gsap.from('.cierre__destello', {
        rotation: -90, scale: 0.6, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: cierre, start: 'top 75%', once: true },
      });
    }
  });

  // Fuentes e imágenes cambian alturas: recalcular posiciones de los triggers
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
