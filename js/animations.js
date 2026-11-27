/* ==========================================================================
   Fresas con Crema · animaciones (GSAP 3.15.1 + ScrollTrigger, servidos
   localmente desde vendor/gsap/)

   Decisiones (Taste · motion.md, Emil Kowalski · animations.dev, skill gsap):
   - Entrada del hero ≈1.1 s, una sola curva sin rebote (power4.out); nada
     empieza en scale(0); el arte del hero nunca se oculta.
   - Parallax: solo en tres capas decorativas del hero (fase 3, etapa 1).
   - Solo transform y opacity: sin saltos de layout.
   - Todo dentro de gsap.matchMedia: con reduced motion se muestra el estado
     final, sin movimiento.

   Mejora progresiva (auditoría #1):
   - El contenido es visible por defecto. Solo las palabras del hero esperan a
     GSAP, y como máximo 700 ms (temporizador en el <head>).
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

  // ¿Llegamos antes del límite de 700 ms? Decidirlo ANTES de cancelar el temporizador.
  const aTiempo = root.classList.contains('anim-pending');
  window.__fccAnimStarted = true;          // el temporizador del <head> ya no actuará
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

    /* --- Hero: entrada (Taste · motion.md, «The hero's entrance») ----------
       Una sola curva: 'power4.out' = cubic-bezier(.22,1,.36,1) de --ease-enter.
       0.00 s  eyebrow y 1.ª palabra suben (700 ms; las líneas, a 80 ms)
       0.24 s  sale la última palabra (máximo 240 ms entre la primera y la última)
       0.50 s  bajada y botones suben 12 px (520 ms, 60 ms entre ellos)
       0.00 s  el arte, como un solo bloque, se asienta de .98 a 1 (900 ms)
       ≈1.14 s  todo quieto. El arte nunca se oculta: el vaso se ve desde el
       primer fotograma (también es la imagen LCP).                            */
    if (aTiempo && !entradaHecha) {
      entradaHecha = true;
      const acciones = document.querySelectorAll('.hero__actions > *');
      // .btn tiene «transition: transform» (hover y press): durante la entrada se
      // apaga, o la transición CSS retrasa cada fotograma de GSAP y el botón
      // termina 12 px abajo. clearProps:'all' la devuelve al terminar, y deja
      // cada pieza sin estilos en línea (si no, anularían el :hover y el :active).
      gsap.set(acciones, { transition: 'none' });
      // Todo con fromTo y valor final explícito: el CSS de espera deja opacidad 0,
      // y un .from() tomaría ese 0 como destino.
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        // Cada palabra empieza entera bajo su máscara (.line, overflow: clip)
        .set('.hero__title', { opacity: 1 }, 0)
        .fromTo('.hero__title .line > span', { yPercent: 130 }, { yPercent: 0, duration: 0.7, stagger: 0.08, clearProps: 'all' }, 0)
        .fromTo('.hero__eyebrow', { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, clearProps: 'all' }, 0)
        .fromTo('.hero__lead', { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.52, clearProps: 'all' }, 0.5)
        .set('.hero__actions', { opacity: 1 }, 0)
        .fromTo(acciones, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.52, stagger: 0.06, clearProps: 'all' }, 0.56)
        // El arte parte de la misma escala que dejó el CSS (.98): sin salto
        .fromTo('.hero__art', { scale: 0.98 }, { scale: 1, duration: 0.9, clearProps: 'all' }, 0)
        // Al final, el h1 y el contenedor de botones también quedan sin estilos en línea
        .set(['.hero__title', '.hero__actions'], { clearProps: 'opacity' });
    }
    root.classList.remove('anim-pending');

    /* --- Hero: parallax sutil (un único ScrollTrigger) -----------------------
       Solo tres capas decorativas; el vaso, el sello, el texto, los botones y
       la onda no se mueven. Profundidad: el plano más lejano es el que más se
       queda atrás al hacer scroll (y positivo); el cercano va un poco por
       delante (y negativo). Solo transform: sin CLS. En compacto, al 40 %.   */
    const k = compact ? 0.4 : 1;
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        // Desde el scroll 0 (el hero ya está a la vista bajo la navegación)
        // hasta que su borde inferior sale por arriba.
        trigger: '.hero', start: 0, end: 'bottom top',
        scrub: 0.6, invalidateOnRefresh: true,
      },
    })
      .to('.hero__halo', { y: 45 * k }, 0)        // lejano
      .to('.hero__orbita', { y: 30 * k }, 0)      // intermedio
      .to('.hero__destello', { y: -20 * k }, 0);  // cercano

    /* --- Presupuesto de scroll (Taste · motion.md) ---------------------------
       «Scrolling moves nothing but the dealt moment»: ninguna sección aparece al
       hacer scroll. Solo se mueven los dos momentos de abajo, cada uno dentro de
       su sección. Todo el texto está visible y en su sitio sin la animación.    */

    /* --- Momento 1 · Esencia: la foto se revela (Taste: picture-develops, film)
       Una vez, al entrar: copia gris y pálida → llegan las sombras (contraste) →
       llega el color, mientras se asienta de un leve zoom. 1.6 s, una sola curva.
       Solo la foto; el texto de la sección no se mueve. Solo se prepara si la foto
       sigue fuera de pantalla (nunca se «apaga» algo que ya se ve).             */
    const media = document.querySelector('.esencia__media');
    if (media && fueraDePantalla(media)) {
      gsap.set(media, { attr: { 'data-revela': '' }, '--dv-g': 1, '--dv-c': 0.55, '--dv-b': 1.22, '--dv-s': 1.04 });
      gsap.timeline({
        defaults: { ease: 'power4.out' },
        scrollTrigger: { trigger: media, start: 'top 75%', once: true },
        onComplete: () => { media.removeAttribute('data-revela'); gsap.set(media, { clearProps: '--dv-g,--dv-c,--dv-b,--dv-s' }); },
      })
        .to(media, { '--dv-c': 1, '--dv-b': 1, duration: 1.0 }, 0)   // primero las sombras
        .to(media, { '--dv-g': 0, duration: 1.15 }, 0.45)            // después el color
        .to(media, { '--dv-s': 1, duration: 1.6 }, 0);               // se asienta
    }

    /* --- Momento 2 · Cierre: las palabras se encienden (Taste: word-highlight)
       Ligado al scroll (scrub) y reversible al subir. Termina antes de que el
       borde superior de la sección llegue a 1/5 de la pantalla.
       Contraste: crema sobre fresa llega a 4.59:1 como máximo, así que el tono
       «apagado» no puede cumplir el 4.5:1 que pide Taste. El titular es texto
       grande (84 px; 42 px en móvil), cuyo mínimo WCAG es 3:1: el tono apagado
       es 75 % crema + 25 % fresa ≈ 3.2:1. Las palabras se envuelven en <span>
       desde aquí, así que el HTML no cambia y, sin GSAP, el titular queda igual. */
    const titulo = document.querySelector('.cierre__title');
    if (titulo) {
      if (!titulo.querySelector('.cierre__palabra')) {
        for (const nodo of [...titulo.childNodes]) {
          if (nodo.nodeType !== Node.TEXT_NODE) continue;          // conserva el <br>
          const frag = document.createDocumentFragment();
          for (const parte of nodo.textContent.split(/(\s+)/)) {
            if (!parte) continue;
            if (/^\s+$/.test(parte)) { frag.append(parte); continue; }
            const w = document.createElement('span'); w.className = 'cierre__palabra'; w.textContent = parte; frag.append(w);
          }
          nodo.replaceWith(frag);
        }
      }
      const css = getComputedStyle(document.documentElement);
      const tinta = css.getPropertyValue('--crema').trim();
      const tenue = gsap.utils.interpolate(tinta, css.getPropertyValue('--fresa').trim(), 0.25);
      gsap.timeline({
        scrollTrigger: { trigger: '.cierre', start: 'top 85%', end: 'top 20%', scrub: true },
      }).fromTo(titulo.querySelectorAll('.cierre__palabra'),
        { color: tenue }, { color: tinta, ease: 'none', duration: 1, stagger: 0.6 });
    }
  });

  // Las fuentes terminan DESPUÉS de «load» (medido: load 1672 ms, fuentes 1705 ms)
  // y cambian alturas: un único recálculo cuando están listas (skill gsap).
  // No se añade un listener de «load»: ScrollTrigger ya recalcula solo en ese
  // evento, y el nuestro lo repetía en el mismo milisegundo.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
